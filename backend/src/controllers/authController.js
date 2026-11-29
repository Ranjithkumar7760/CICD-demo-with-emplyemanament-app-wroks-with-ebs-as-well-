import * as authService from '../services/authService.js';

export async function signup(req, res, next) { try { res.status(201).json({ success: true, data: await authService.signup(req.body) }); } catch (error) { next(error); } }
export async function login(req, res, next) { try { res.json({ success: true, data: await authService.login(req.body) }); } catch (error) { next(error); } }
