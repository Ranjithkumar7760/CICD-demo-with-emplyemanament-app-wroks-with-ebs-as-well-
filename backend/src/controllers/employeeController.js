import * as employeeService from '../services/employeeService.js';

export async function list(req, res, next) { try { res.json({ success: true, data: await employeeService.listEmployees(req.query) }); } catch (error) { next(error); } }
export async function get(req, res, next) { try { res.json({ success: true, data: await employeeService.getEmployee(req.params.id) }); } catch (error) { next(error); } }
export async function create(req, res, next) { try { res.status(201).json({ success: true, data: await employeeService.createEmployee(req.body) }); } catch (error) { next(error); } }
export async function update(req, res, next) { try { res.json({ success: true, data: await employeeService.updateEmployee(req.params.id, req.body) }); } catch (error) { next(error); } }
export async function remove(req, res, next) { try { await employeeService.deleteEmployee(req.params.id); res.status(204).send(); } catch (error) { next(error); } }
export async function dashboard(req, res, next) { try { res.json({ success: true, data: await employeeService.getDashboardStats() }); } catch (error) { next(error); } }
