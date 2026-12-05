// An error that carries an HTTP status code (400, 404, 409, ...).
export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}