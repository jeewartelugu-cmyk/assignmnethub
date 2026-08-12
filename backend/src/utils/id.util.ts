export class IdGenerator {
  static generate(length = 9): string {
    return Math.random().toString(36).substr(2, length);
  }
}

export class UserIdGenerator {
  /**
   * Derive a unique 4-letter prefix for a college.
   * Examples:
   *  - SRM University AP -> SRMU
   *  - VIT University -> VITU
   *  - KL University -> KLUU
   *  - ABC College -> ABCC
   *  - ABC Institute -> ABCI
   */
  static getCollegePrefix(
    collegeInput: { id?: string; name?: string; shortName?: string } | string,
    allColleges: any[] = []
  ): string {
    let name = '';
    let shortName = '';
    let collegeId = '';

    if (typeof collegeInput === 'string') {
      name = collegeInput;
      const found = allColleges.find(
        (c) =>
          String(c.id) === collegeInput ||
          String(c.name || '').toLowerCase() === collegeInput.toLowerCase() ||
          (c.shortName && String(c.shortName).toLowerCase() === collegeInput.toLowerCase())
      );
      if (found) {
        name = found.name || name;
        shortName = found.shortName || '';
        collegeId = found.id || '';
      }
    } else if (collegeInput && typeof collegeInput === 'object') {
      name = collegeInput.name || '';
      shortName = collegeInput.shortName || '';
      collegeId = collegeInput.id || '';
    }

    const nameUpper = String(name || '').trim().toUpperCase();
    const shortUpper = String(shortName || '').trim().toUpperCase();

    const cleanName = nameUpper.replace(/[^A-Z0-9]/g, '');
    let prefix3 = cleanName.substring(0, 3);
    if (nameUpper.includes('SRM')) prefix3 = 'SRM';
    else if (nameUpper.includes('VIT')) prefix3 = 'VIT';
    else if (nameUpper.includes('KL')) prefix3 = 'KLU';

    return (prefix3 + 'W').toUpperCase();
  }

  /**
   * Generate next User ID for a college based on existing users.
   * Format: [Prefix][RunningNumber] (e.g., SRMU001, SRMU002, SRMU1000)
   */
  static generateUserId(
    collegeInput: { id?: string; name?: string; shortName?: string } | string,
    existingUsers: any[] = [],
    allColleges: any[] = []
  ): string {
    let collegeObj: { id?: string; name: string; shortName?: string };

    if (typeof collegeInput === 'string') {
      const inputStr = collegeInput.trim();
      const found = allColleges.find(
        (c) =>
          String(c.id) === inputStr ||
          String(c.name || '').toLowerCase() === inputStr.toLowerCase() ||
          (c.shortName && String(c.shortName).toLowerCase() === inputStr.toLowerCase())
      );
      if (found) {
        collegeObj = found;
      } else {
        collegeObj = { name: inputStr };
      }
    } else {
      collegeObj = (collegeInput as any) || { name: 'Default College' };
    }

    const prefix = this.getCollegePrefix(collegeObj, allColleges);

    const targetCollegeId = String(collegeObj.id || '').trim().toLowerCase();
    const targetCollegeName = String(collegeObj.name || '').trim().toLowerCase();

    const collegeUsers = existingUsers.filter((u) => {
      if (!u) return false;
      const uCollegeId = String(u.collegeId || '').trim().toLowerCase();
      const uCollegeName = String(u.collegeName || u.college || '').trim().toLowerCase();
      const uUserId = String(u.userId || u.adminId || u.id || '').trim().toUpperCase();

      const matchesCollege =
        (targetCollegeId && uCollegeId === targetCollegeId) ||
        (targetCollegeName && uCollegeName === targetCollegeName);

      const matchesPrefix = uUserId.startsWith(prefix);

      return matchesCollege || matchesPrefix;
    });

    let maxNum = 0;
    const regex = new RegExp(`^${prefix}(\\d+)$`, 'i');

    for (const u of collegeUsers) {
      const uUserId = String(u.userId || u.adminId || u.id || '').trim().toUpperCase();
      const match = uUserId.match(regex);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }

    const nextNum = maxNum + 1;
    const numStr = String(nextNum).padStart(3, '0');

    return `${prefix}${numStr}`;
  }
}

export class OrderIdGenerator {
  /**
   * Derive the 3-letter order-ID prefix for a college.
   * Prefers college.shortName (first 3 letters), falls back to college.name.
   * Examples: "SRM University AP" (shortName "SRM") -> SRM, "VIT" -> VIT
   */
  static getOrderPrefix(college: { id?: string; name?: string; shortName?: string } | undefined | null): string {
    const source = (college?.shortName || college?.name || 'GEN').toString();
    const clean = source.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const prefix = clean.substring(0, 3) || 'GEN';
    return prefix.padEnd(3, 'X');
  }

  /**
   * Atomically generate the next college-wise sequential Order ID
   * (e.g. SRM001, SRM002, ..., SRM999, SRM1000, VIT001, ...).
   * Each college maintains its own independent counter, and the atomic
   * $inc via findOneAndUpdate guarantees no duplicate IDs even under
   * concurrent order creation.
   */
  static async generateOrderId(collegeId: string, college: { id?: string; name?: string; shortName?: string } | undefined | null): Promise<{ orderId: string; collegePrefix: string; orderSequence: number }> {
    const { CounterModel } = await import("../models/order.model");
    const prefix = this.getOrderPrefix(college);
    const key = String(collegeId || prefix);

    const counter = await (CounterModel as any).findOneAndUpdate(
      { collegeId: key },
      { $inc: { lastOrderNumber: 1 }, $set: { collegePrefix: prefix, updatedAt: Date.now() } },
      { new: true, upsert: true }
    ).lean();

    const seq = counter.lastOrderNumber;
    const numStr = String(seq).padStart(3, '0');
    return { orderId: `${prefix}${numStr}`, collegePrefix: prefix, orderSequence: seq };
  }
}

export function isSameCollege(
  c1Input: string | undefined | null,
  c2Input: string | undefined | null,
  allColleges: any[] = []
): boolean {
  if (!c1Input || !c2Input) return false;
  const c1 = String(c1Input).trim().toLowerCase();
  const c2 = String(c2Input).trim().toLowerCase();
  if (c1 === c2) return true;

  if ((c1 === '1' && c2 === 'srmap') || (c1 === 'srmap' && c2 === '1')) return true;
  if ((c1 === '2' && c2 === 'vit') || (c1 === 'vit' && c2 === '2')) return true;

  const found1 = allColleges.find(
    (c) =>
      String(c.id).toLowerCase() === c1 ||
      String(c.name || '').toLowerCase() === c1 ||
      (c.shortName && String(c.shortName).toLowerCase() === c1)
  );

  const found2 = allColleges.find(
    (c) =>
      String(c.id).toLowerCase() === c2 ||
      String(c.name || '').toLowerCase() === c2 ||
      (c.shortName && String(c.shortName).toLowerCase() === c2)
  );

  if (found1 && found2) {
    return String(found1.id) === String(found2.id);
  }
  if (found1) {
    return String(found1.id).toLowerCase() === c2 ||
           String(found1.name || '').toLowerCase() === c2 ||
           (found1.shortName && String(found1.shortName).toLowerCase() === c2);
  }
  if (found2) {
    return String(found2.id).toLowerCase() === c1 ||
           String(found2.name || '').toLowerCase() === c1 ||
           (found2.shortName && String(found2.shortName).toLowerCase() === c1);
  }

  return false;
}

export default IdGenerator;
