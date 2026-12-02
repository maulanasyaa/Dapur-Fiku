import type { NextFunction, Request, Response } from 'express';
import * as ingredientServices from '../services/ingredient.service.js';

export const listIngredients = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const items = await ingredientServices.listIngredients();
    return res.json(items);
  } catch (error) {
    next(error);
  }
};

export const getIngredient = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const item = await ingredientServices.getIngredientById(id);
    return res.json(item);
  } catch (error) {
    next(error);
  }
};

export const createIngredient = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const body = req.validated?.body;
    const created = await ingredientServices.createIngredient(body);
    return res.status(201).json(created);
  } catch (error) {
    next(error);
  }
};

export const updateIngredient = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const body = req.validated?.body;
    const updated = await ingredientServices.updateIngredient(id, body);
    return res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const deleteIngredient = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const deleted = await ingredientServices.deleteIngredient(id);
    return res.json(deleted);
  } catch (error) {
    next(error);
  }
};

export const createMovement = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const body = req.validated?.body;
    const movement = await ingredientServices.createStockMovement({
      ingredientId: id,
      ...body,
    });
    return res.status(201).json(movement);
  } catch (error) {
    next(error);
  }
};

export const listMovements = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const movements = await ingredientServices.listMovements(req.query.ingredientId as string | undefined);
    return res.json(movements);
  } catch (error) {
    next(error);
  }
};
