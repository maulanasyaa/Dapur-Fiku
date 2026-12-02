import type { NextFunction, Request, Response } from 'express';
import * as productServices from '../services/product.service.js';

export const listProducts = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const products = await productServices.listProducts();
    return res.json(products);
  } catch (error) {
    next(error);
  }
};

export const getProduct = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const product = await productServices.getProductById(req.params.id);
    return res.json(product);
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const body = req.validated?.body;
    const product = await productServices.createProduct(body);
    return res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const body = req.validated?.body;
    const product = await productServices.updateProduct(req.params.id, body);
    return res.json(product);
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const deleted = await productServices.deleteProduct(req.params.id);
    return res.json(deleted);
  } catch (error) {
    next(error);
  }
};
