import { ApplicationRepository } from "../repositories/application.repository";
import { UserRepository } from "../repositories/user.repository";
import { CollegeRepository } from "../repositories/college.repository";
import { UserIdGenerator, IdGenerator } from "../utils/id.util";
import { EmailService } from "./email.service";
import { extractDDMMYYYY } from "./auth.service";
import bcrypt from 'bcryptjs';
import { SocketManager } from "../socket/socket.manager";

export class ApplicationService {
  static async getApplications() {
    return ApplicationRepository.getAll();
  }

  static async getApplicationById(id: string) {
    return ApplicationRepository.findById(id);
  }

  /** Case/space/punctuation-insensitive normalization, mirrors college.model.ts */
  private static normalizeCollege(name: string): string {
    return (name || '').toLowerCase().replace(/[\s\-_'".]+/g, '');
  }

  /**
   * Checks whether an email is already used by a pending/approved/rejected
   * application OR an existing user/writer account. Returns a clear reason
   * string if blocked, or null if the email is free to use.
   */
  static async checkDuplicateEmail(email: string): Promise<string | null> {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return "Email is required.";

    const { ApplicationModel } = await import("../models/application.model");
    const existingApp = await (ApplicationModel as any).findOne({
      emailNormalized: normalized,
      isDeleted: { $ne: true }
    }).lean();
    if (existingApp) {
      return "An application or account already exists with this email address.";
    }

    const existingUser = await UserRepository.findByLogin(normalized);
    if (existingUser) {
      return "An application or account already exists with this email address.";
    }

    return null;
  }

  /**
   * Looks for an existing (non-deleted) college whose normalized name matches
   * the given name, so the frontend can suggest it instead of letting the
   * applicant create a near-duplicate college entry.
   */
  static async findMatchingCollege(collegeName: string) {
    if (!collegeName) return null;
    const normalized = this.normalizeCollege(collegeName);
    const colleges = await CollegeRepository.getAll();
    return colleges.find((c: any) =>
      !c.isDeleted && this.normalizeCollege(c.name) === normalized
    ) || null;
  }

  static async createApplication(applicationData: any) {
    const email = String(applicationData.email || '').trim().toLowerCase();
    const dupReason = await this.checkDuplicateEmail(email);
    if (dupReason) {
      throw new Error(dupReason);
    }

    // Prevent duplicate colleges: if an existing college normalizes to the same
    // name, snap the application to that existing college instead of letting a
    // near-duplicate be created downstream.
    const requestedCollegeName = applicationData.collegeName || applicationData.college || '';
    const matchedCollege = await this.findMatchingCollege(requestedCollegeName);

    const payload = {
      ...applicationData,
      email,
      collegeName: matchedCollege ? matchedCollege.name : requestedCollegeName,
      collegeId: matchedCollege ? matchedCollege.id : (applicationData.collegeId || applicationData.college),
    };

    let result;
    try {
      result = await ApplicationRepository.create(payload);
    } catch (e: any) {
      // Catch the DB-level unique index as a final safety net (race conditions)
      if (e?.code === 11000) {
        throw new Error("An application or account already exists with this email address.");
      }
      throw e;
    }

    // Real-time: tell DBA a new application arrived
    try { SocketManager.emit('role:dba', 'application:submitted', { application: result }); } catch (e) {}
    return result;
  }

  static async updateApplication(id: string, updateData: any) {
    const existing = await ApplicationRepository.findById(id);
    const updated = await ApplicationRepository.update(id, updateData);
    
    if (updateData.status === 'APPROVED' && existing && existing.status !== 'APPROVED') {
      await this.processApproval(existing);
    }
    return updated;
  }

  static async updateStatus(id: string, updateData: { status: string; remarks?: string; reason?: string; reviewedBy?: string; reviewedAt?: number; updatedAt?: Date }) {
    const existing = await ApplicationRepository.findById(id);
    const updated = await ApplicationRepository.update(id, updateData);

    if (updateData.status === 'APPROVED' && existing && existing.status !== 'APPROVED') {
      await this.processApproval(existing);
    }

    // Real-time: notify DBA + applicant
    try {
      const evt = updateData.status === 'APPROVED' ? 'application:approved' : 'application:rejected';
      SocketManager.emit('role:dba', evt, { application: updated });
      if (existing?.applicantUserId) SocketManager.emitToUser(existing.applicantUserId, evt, { application: updated });
    } catch (e) {}

    return updated;
  }

  private static async processApproval(app: any) {
    const mongoose = await import("mongoose");
    const session = await mongoose.default.startSession();
    session.startTransaction();

    try {
      const email = String(app.email || '').trim().toLowerCase();
      if (!email) {
        await session.abortTransaction();
        session.endSession();
        return;
      }

      const { UserModel } = await import("../models/user.model");
      const { ApplicationModel } = await import("../models/application.model");
      const { WriterPaymentDetailsModel } = await import("../models/writer_payment.model");
      const { NotificationModel } = await import("../models/notification.model");
      const { AuditLogModel } = await import("../models/system.model");

      const existingUser = await (UserModel as any).findOne({ 
        $or: [
          { email }, 
          { id: email }
        ] 
      }).session(session).lean();

      const colleges = await CollegeRepository.getAll();
      const users = await (UserModel as any).find({}).session(session).lean();
      const customUserId = UserIdGenerator.generateUserId(app.college || '1', users, colleges);

      const tempPassword = extractDDMMYYYY(app.dob);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      let savedUser: any;
      if (!existingUser) {
        const newUser = {
          id: Math.random().toString(36).substring(2, 11),
          userId: customUserId,
          adminId: customUserId,
          name: app.name,
          email: email,
          phone: app.contact || app.phone || app.mobile,
          mobile: app.contact || app.phone || app.mobile,
          role: 'WRITER',
          password: hashedPassword,
          dob: app.dob,
          collegeId: app.college,
          collegeName: app.college,
          department: app.department,
          year: app.year,
          accountStatus: 'ACTIVE',
          status: 'ACTIVE',
          isFirstLogin: true,
          mustChangePassword: true,
          createdAt: Date.now(),
          updatedAt: new Date()
        };
        const createdArray = await (UserModel as any).create([newUser], { session });
        savedUser = createdArray[0].toObject ? createdArray[0].toObject() : createdArray[0];
      } else {
        const writerUserId = existingUser.userId || customUserId;
        savedUser = await (UserModel as any).findOneAndUpdate(
          { id: existingUser.id },
          {
            $set: {
              userId: writerUserId,
              adminId: writerUserId,
              role: 'WRITER',
              password: hashedPassword,
              dob: app.dob || existingUser.dob,
              accountStatus: 'ACTIVE',
              status: 'ACTIVE',
              isFirstLogin: true,
              mustChangePassword: true,
              updatedAt: new Date()
            }
          },
          { session, returnDocument: 'after' }
        ).lean();
      }

      if (!savedUser) throw new Error("Failed to persist user document in MongoDB");

      const appUpdate = await (ApplicationModel as any).findOneAndUpdate(
        { id: app.id },
        {
          $set: {
            adminId: customUserId,
            writerId: customUserId,
            applicantUserId: customUserId
          }
        },
        { session, returnDocument: 'after' }
      ).lean();

      if (!appUpdate) throw new Error("Failed to update application status in MongoDB");

      // Automatically create WriterPaymentDetails with NOT_CONFIGURED status
      const paymentDetailsId = IdGenerator.generate();
      const initialDetails = {
        id: paymentDetailsId,
        writerId: customUserId,
        writerUserId: customUserId,
        writerName: app.name,
        collegeId: app.college,
        collegeName: app.college,
        upiEnabled: !!app.upiId,
        upiId: app.upiId || '',
        bankEnabled: false,
        accountHolderName: '',
        bankName: '',
        accountNumber: '',
        ifscCode: '',
        qrEnabled: false,
        qrImageUrl: '',
        preferredMethod: 'UPI',
        isVerified: false,
        paymentStatus: 'NOT_CONFIGURED',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const payDetails = await (WriterPaymentDetailsModel as any).findOneAndUpdate(
        { writerId: customUserId },
        { $set: initialDetails },
        { session, upsert: true, returnDocument: 'after' }
      ).lean();

      if (!payDetails) throw new Error("Failed to create WriterPaymentDetails in MongoDB");

      // Generate Writer Approved Notification
      const notificationId = IdGenerator.generate();
      const newNotification = {
        id: notificationId,
        targetUserId: customUserId,
        isGlobal: false,
        title: "Application Approved 🎉",
        message: `Welcome ${app.name}! Your application to join as a writer has been approved. Your Writer ID is ${customUserId}. Use your date of birth (${tempPassword}) as your temporary password to log in.`,
        isRead: false,
        timestamp: Date.now()
      };
      await (NotificationModel as any).create([newNotification], { session });

      // Create Audit Log
      const auditId = IdGenerator.generate();
      const newAuditLog = {
        id: auditId,
        action: 'WRITER_APPROVED',
        adminId: 'system',
        adminName: 'System',
        timestamp: Date.now(),
        details: `Writer ID ${customUserId} (${app.name}) approved and registered.`
      };
      await (AuditLogModel as any).create([newAuditLog], { session });

      // Commit transaction
      await session.commitTransaction();
      session.endSession();

      // Send email asynchronously outside transaction
      await EmailService.sendWriterApprovalEmail(email, app.name, tempPassword).catch(err => {
        console.error("Failed to send writer approval email:", err);
      });
    } catch (e) {
      await session.abortTransaction();
      session.endSession();
      console.error("Error processing writer approval transaction:", e);
      throw e;
    }
  }

  static async deleteApplication(id: string) {
    return ApplicationRepository.delete(id);
  }

  static async moveApplication(id: string, newCollegeId: string, newCollegeName: string | undefined, movedBy: string) {
    return ApplicationRepository.update(id, {
      collegeId: newCollegeId,
      college: newCollegeId,
      collegeName: newCollegeName || newCollegeId,
      movedAt: Date.now(),
      movedBy,
      updatedAt: new Date(),
    });
  }
}

