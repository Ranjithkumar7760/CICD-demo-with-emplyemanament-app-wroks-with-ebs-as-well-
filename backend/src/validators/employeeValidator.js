import { body, query as queryParam, param } from 'express-validator';

const statuses = ['Active', 'Inactive', 'On Leave', 'Terminated'];

export const employeeIdParam = [param('id').isInt({ min: 1 }).withMessage('Employee id must be a positive integer')];

export const listEmployeesValidator = [
  queryParam('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  queryParam('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  queryParam('sortBy').optional().isIn(['created_at', 'first_name', 'last_name', 'department', 'joining_date']).withMessage('Invalid sort field'),
  queryParam('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc')
];

export const employeeValidator = [
  body('employee_id').trim().notEmpty().isLength({ max: 30 }).withMessage('Employee ID is required and must be 30 characters or fewer'),
  body('first_name').trim().notEmpty().isLength({ max: 80 }).withMessage('First name is required'),
  body('last_name').trim().notEmpty().isLength({ max: 80 }).withMessage('Last name is required'),
  body('email').trim().isEmail().normalizeEmail().withMessage('A valid email is required'),
  body('phone').trim().matches(/^\+?[0-9 ()-]{7,30}$/).withMessage('A valid phone number is required'),
  body('department').trim().notEmpty().isLength({ max: 100 }).withMessage('Department is required'),
  body('designation').trim().notEmpty().isLength({ max: 120 }).withMessage('Designation is required'),
  body('salary').isFloat({ min: 0.01 }).withMessage('Salary must be positive'),
  body('joining_date').isISO8601().withMessage('Joining date must be a valid date'),
  body('employment_status').isIn(statuses).withMessage('Employment status is invalid')
];
