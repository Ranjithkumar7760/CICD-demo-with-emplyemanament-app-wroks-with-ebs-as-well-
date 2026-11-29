export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const notFoundHandler = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

export const errorHandler = (error, req, res, next) => {
  console.error(error.message);
  const statusCode = error.statusCode || (error.code === '23505' ? 409 : 500);
  const message = error.code === '23505' ? 'Employee ID or email already exists' : error.message || 'Internal server error';
  res.status(statusCode).json({ success: false, message });
};
