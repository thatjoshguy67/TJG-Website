'use client';

import { useEffect } from 'react';
import { projectResults, projectTool, querySchema } from '../../lib/projectTool';

type Registry = {
  registerTool(tool: object, options: { signal: AbortSignal }): Promise<void> | void;
};

export default function WebMCP() {
  useEffect(() => {
    const manager = (window as Window & { toolManager?: Registry }).toolManager;
    const registry = manager?.registerTool ? manager : (document as Document & { modelContext?: Registry }).modelContext;
    if (!registry?.registerTool) return;
    const controller = new AbortController();
    const { name, ...properties } = projectTool;
    const inputSchema = { type: 'object', properties: { query: querySchema }, additionalProperties: false };
    const execute = async ({ query = '' }: { query?: string }) => {
      const response = await fetch('/projects.json?q=' + encodeURIComponent(query), { signal: controller.signal });
      if (!response.ok) throw new Error('Project search failed');
      return response.json();
    };
    const tool = registry === manager
      ? { name, naturalLanguageProperties: { ...properties, inputSchema, outputSchema: projectResults }, execute }
      : { name, ...properties, inputSchema, execute };
    async function register(target: Registry) {
      try {
        await target.registerTool(tool, { signal: controller.signal });
      } catch (error) {
        if (!controller.signal.aborted) console.warn('WebMCP registration failed', error);
      }
    }
    void register(registry);
    return () => controller.abort();
  }, []);
  return null;
}
