import multer from 'multer';
import { BadRequestError } from '../errors';
import { RequestHandler } from 'express';

class FileMiddleware {
  private storage = multer.memoryStorage();

  /**
   * Dynamically creates a file filter based on allowed MIME types
   * @param allowedTypes - string or array of MIME type substrings (e.g., 'csv', 'image', 'pdf')
   */
  public fileFilter = (
    allowedTypes: string | string[],
  ): multer.Options['fileFilter'] => {
    const types = Array.isArray(allowedTypes) ? allowedTypes : [allowedTypes];

    return (
      req: Express.Request,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      const isAllowed = types.some((type) => file.mimetype.includes(type));

      if (!isAllowed) {
        return cb(
          new BadRequestError(
            `Invalid file type. Allowed: ${types.join(', ')}`,
          ),
          false,
        );
      }

      cb(null, true);
    };
  };

  /**
   * Generate upload middleware
   * @param fieldName - name of the form field
   * @param filterFn - optional multer fileFilter
   */
  public upload = (
    fieldName: string,
    allowedTypes: string | string[],
  ): RequestHandler => {
    return multer({
      storage: this.storage,
      fileFilter: this.fileFilter(allowedTypes),
    }).single(fieldName);
  };
}

export default new FileMiddleware();
