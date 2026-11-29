import { query } from '../db/database.js';
import { AppError } from '../middleware/errorHandler.js';

const fields = 'id, employee_id, first_name, last_name, email, phone, department, designation, salary, joining_date, employment_status, created_at, updated_at';
const sortableFields = new Set(['created_at', 'first_name', 'last_name', 'department', 'joining_date']);

export async function listEmployees({ page = 1, limit = 10, search = '', department = '', status = '', sortBy = 'created_at', sortOrder = 'desc' }) {
  const values = [];
  const where = [];
  const add = (value) => { values.push(value); return `$${values.length}`; };
  if (search) {
    const searchParam = add(`%${search}%`);
    where.push(`(first_name ILIKE ${searchParam} OR last_name ILIKE ${searchParam} OR employee_id ILIKE ${searchParam} OR email ILIKE ${searchParam})`);
  }
  if (department) where.push(`department = ${add(department)}`);
  if (status) where.push(`employment_status = ${add(status)}`);
  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const safeSort = sortableFields.has(sortBy) ? sortBy : 'created_at';
  const safeOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';
  const countResult = await query(`SELECT COUNT(*)::int AS total FROM employees ${whereClause}`, values);
  const offset = (Number(page) - 1) * Number(limit);
  const rows = await query(`SELECT ${fields} FROM employees ${whereClause} ORDER BY ${safeSort} ${safeOrder} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [...values, Number(limit), offset]);
  return { employees: rows.rows, pagination: { page: Number(page), limit: Number(limit), total: countResult.rows[0].total, totalPages: Math.ceil(countResult.rows[0].total / Number(limit)) } };
}

export async function getEmployee(id) {
  const result = await query(`SELECT ${fields} FROM employees WHERE id = $1`, [id]);
  if (!result.rows[0]) throw new AppError('Employee not found', 404);
  return result.rows[0];
}

export async function createEmployee(employee) {
  const values = [employee.employee_id, employee.first_name, employee.last_name, employee.email, employee.phone, employee.department, employee.designation, employee.salary, employee.joining_date, employee.employment_status];
  const result = await query(`INSERT INTO employees (employee_id, first_name, last_name, email, phone, department, designation, salary, joining_date, employment_status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${fields}`, values);
  return result.rows[0];
}

export async function updateEmployee(id, employee) {
  const values = [employee.employee_id, employee.first_name, employee.last_name, employee.email, employee.phone, employee.department, employee.designation, employee.salary, employee.joining_date, employee.employment_status, id];
  const result = await query(`UPDATE employees SET employee_id=$1, first_name=$2, last_name=$3, email=$4, phone=$5, department=$6, designation=$7, salary=$8, joining_date=$9, employment_status=$10, updated_at=NOW() WHERE id=$11 RETURNING ${fields}`, values);
  if (!result.rows[0]) throw new AppError('Employee not found', 404);
  return result.rows[0];
}

export async function deleteEmployee(id) {
  const result = await query('DELETE FROM employees WHERE id = $1 RETURNING id', [id]);
  if (!result.rows[0]) throw new AppError('Employee not found', 404);
}

export async function getDashboardStats() {
  const result = await query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE employment_status = 'Active')::int AS active, COUNT(*) FILTER (WHERE employment_status = 'Inactive')::int AS inactive, COUNT(*) FILTER (WHERE employment_status = 'On Leave')::int AS on_leave FROM employees`);
  const departments = await query('SELECT department AS name, COUNT(*)::int AS value FROM employees GROUP BY department ORDER BY value DESC');
  const recent = await query(`SELECT ${fields} FROM employees ORDER BY created_at DESC LIMIT 5`);
  return { summary: result.rows[0], departments: departments.rows, recent: recent.rows };
}
