import { Router } from 'express';
import * as controller from '../controllers/employeeController.js';
import { employeeIdParam, employeeValidator, listEmployeesValidator } from '../validators/employeeValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
router.get('/dashboard', controller.dashboard);
router.get('/', listEmployeesValidator, validateRequest, controller.list);
router.get('/:id', employeeIdParam, validateRequest, controller.get);
router.post('/', employeeValidator, validateRequest, controller.create);
router.put('/:id', [...employeeIdParam, ...employeeValidator], validateRequest, controller.update);
router.delete('/:id', employeeIdParam, validateRequest, controller.remove);
export default router;
