import express from 'express';
import { transactionController } from '../controllers/transactionController.js';
import { validateTransaction } from '../middleware/validateTransaction.js';

export function transactionRoutes(store) {
  const router = express.Router();
  const controller = transactionController(store);
  router.use(express.json({ limit: '32kb' }));
  router.get('/', controller.list);
  router.post('/', validateTransaction, controller.create);
  router.put('/:id', validateTransaction, controller.update);
  router.delete('/:id', controller.remove);
  return router;
}
