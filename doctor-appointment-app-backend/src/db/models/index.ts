import { Sequelize } from 'sequelize';
import { registry } from './model-registry';

// Everything from all domains
export * from './doctor';
export * from './patient';
export * from './booking';
export * from './finance';

// Main initialization function
export function init(connection: Sequelize) {
  // Initialize all models
  registry.initializeAll(connection);

  // Create associations between models
  registry.associateAll();

  return registry.getAllModels();
}
