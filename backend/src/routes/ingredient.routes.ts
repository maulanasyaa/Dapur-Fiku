import { Router } from 'express';
import {
  createIngredient,
  createMovement,
  deleteIngredient,
  getIngredient,
  listIngredients,
  listMovements,
  updateIngredient,
} from '../controllers/ingredient.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  createIngredientSchema,
  createMovementSchema,
  updateIngredientSchema,
} from '../validators/ingredient.validator.js';

const router = Router();

router.get('/', listIngredients);
router.post('/', validate(createIngredientSchema), createIngredient);
router.get('/movements', listMovements);
router.get('/:id', getIngredient);
router.patch('/:id', validate(updateIngredientSchema), updateIngredient);
router.delete('/:id', deleteIngredient);
router.post('/:id/movements', validate(createMovementSchema), createMovement);

export default router;
