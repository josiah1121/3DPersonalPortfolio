import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

describe('GitHub Actions workflow', () => {
  const workflowPath = path.resolve(__dirname, '../.github/workflows/ci.yaml');
  const config = yaml.load(fs.readFileSync(workflowPath, 'utf8'));

  it('triggers on main, JCDevBranch, and pull requests to main', () => {
    expect(config.on.push.branches).toContain('main');
    expect(config.on.push.branches).toContain('JCDevBranch');
    expect(config.on.pull_request.branches).toContain('main');
  });

  it('uses Node 20, lint, test, and a Vite build', () => {
    const steps = config.jobs['test-and-build'].steps;
    const setupNode = steps.find((step) => step.uses?.includes('setup-node'));
    expect(setupNode.with['node-version']).toBe('20');
    const names = steps.map((step) => step.name || step.run);
    expect(names.findIndex((name) => name?.includes('Run linter'))).toBeLessThan(
      names.findIndex((name) => name?.includes('Run Unit Tests')),
    );
    expect(steps.some((step) => step.run === 'npm run build')).toBe(true);
  });

  it('uploads the Vite dist folder and deploys only from main', () => {
    const upload = config.jobs['test-and-build'].steps.find((step) => step.uses?.includes('upload-pages-artifact'));
    expect(upload.with.path).toBe('./dist');
    expect(config.jobs.deploy.if).toContain('refs/heads/main');
    expect(config.permissions.pages).toBe('write');
  });
});
