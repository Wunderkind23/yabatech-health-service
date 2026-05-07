import { Request, Response, NextFunction } from 'express';

export default class ExampleController {
  // protected async startAppraisalCycle(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction,
  // ) {
  //   try {
  //     const { company, params } = req;
  //     const data = await skillsetAppraisalCycleService.startAppraisalCycle(
  //       company.id,
  //       Number(params.id),
  //     );
  //     res
  //       .status(200)
  //       .json({ message: 'Skillset appraisal cycle started', data });
  //   } catch (err) {
  //     next(err);
  //   }
  // }
}
