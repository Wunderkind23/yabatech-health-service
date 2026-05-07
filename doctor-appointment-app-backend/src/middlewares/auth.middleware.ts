import { Request, Response, NextFunction } from 'express';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../errors';
import { authService } from '../services';

class AuthenticationMiddleware {
  public async validateUserAccess(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { authorization } = req.headers;

      if (!authorization) throw new BadRequestError('No token provided.');

      let token: string;
      if (authorization.startsWith('Bearer ')) {
        [, token] = authorization.split(' ');
      } else {
        token = authorization;
      }

      if (!token) throw new BadRequestError('No token provided.');

      const user = authService.verifyToken(token);

      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  }

  public async getPermissionAccessDoctors(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        user: {
          payload: { doctor },
        },
      } = req;

      if (!doctor) {
        throw new UnauthorizedError(
          'You do not have permission to perform this operation.',
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  }

  public async getPermissionAccessPatients(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        user: {
          payload: { patient },
        },
      } = req;

      if (!patient) {
        throw new UnauthorizedError(
          'You do not have permission to perform this operation.',
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  }

  protected async validateLogAccess(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        query: { q },
      } = req;

      if (!q || q !== 'access-logs') {
        throw new NotFoundError();
      }

      return next();
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthenticationMiddleware();
