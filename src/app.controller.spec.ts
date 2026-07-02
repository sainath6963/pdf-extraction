import { AppController } from './app.controller';

describe('AppController', () => {
  const logger = {
    log: jest.fn(),
  } as any;

  const workflowStore = {
    listPackages: jest.fn().mockReturnValue([]),
  } as any;

  const controller = new AppController(logger, workflowStore);

  it('returns root metadata', () => {
    const result = controller.getRoot();
    expect(result.name).toBe('PDF Extraction API');
    expect(result.documentation).toBe('/api/docs');
  });

  it('returns health metadata', () => {
    const result = controller.getHealth();
    expect(result.status).toBe('healthy');
    expect(result.packageCount).toBe(0);
    expect(logger.log).toHaveBeenCalled();
  });
});
