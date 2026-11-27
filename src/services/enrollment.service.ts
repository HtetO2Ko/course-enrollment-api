import type { EnrollmentRepo } from "../repositories/enrollment.repository";
import type { UserJwtPayload } from "../types/auth";
import type { TCreateEnrollment } from "../types/enrollment";

export class EnrollmentService {
  constructor(private enrollmentRepo: EnrollmentRepo) {}

  public async create(data: TCreateEnrollment, reqUser: UserJwtPayload) {
    return await this.enrollmentRepo.create(data, reqUser);
  }

  public async getMyEnrollments(reqUser: UserJwtPayload) {
    return await this.enrollmentRepo.getMyEnrollments(reqUser);
  }

  async removeMine(enrollmentid: string, userid: string) {
    return this.enrollmentRepo.removeMine(enrollmentid, userid);
  }

  public async getUnapprovedEnrollments(page: number, perPage: number) {
    return await this.enrollmentRepo.getUnapprovedEnrollments(page, perPage);
  }

  public async approveEnrollment(enrollmentid: string) {
    return await this.enrollmentRepo.approveEnrollment(enrollmentid);
  }
}
