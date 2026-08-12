import { SupportRepository } from "../repositories/support.repository";

export class TicketService {
  static async getTickets() {
    return SupportRepository.getAllTickets();
  }

  static async createTicket(ticketData: any) {
    return SupportRepository.createTicket(ticketData);
  }

  static async updateTicket(id: string, updateData: any) {
    return SupportRepository.updateTicket(id, updateData);
  }
}
