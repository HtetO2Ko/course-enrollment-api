import type { CourseRepo } from "../repositories/course.repository";
import type { UserJwtPayload } from "../types/auth";
import type { TCreateCourse, TUpdateCourse } from "../types/course";

export class CourseService {
  constructor(private courseRepo: CourseRepo) {
    this.courseRepo = courseRepo;
  }

  public async create(data: TCreateCourse, reqUser: UserJwtPayload) {
    const create = await this.courseRepo.create(data, reqUser);
    return create;
  }

  public async getAll(search?: string, page: number = 1, perPage: number = 10) {
    return await this.courseRepo.getAll(search, page, perPage);
  }

  public async update(data: TUpdateCourse, courseid: string) {
    return await this.courseRepo.update(data, courseid);
  }

  public async delete(courseid: string) {
    return await this.courseRepo.delete(courseid);
  }
}
