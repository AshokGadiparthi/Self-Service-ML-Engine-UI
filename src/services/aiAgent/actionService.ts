/**
 * AI Agent Action Service
 * Service layer for Phase 3 action endpoints
 */

const API_BASE = 'http://192.168.1.147:8000/api/v1/ai-agent';

export const agentActionService = {
  /**
   * Start Auto-ML with uploaded CSV file
   * POST /api/v1/ai-agent/auto-ml
   */
  async startAutoML(file: File, options?: {
    projectName?: string;
    targetColumn?: string;
    mode?: 'suggest' | 'apply';
  }) {
    const formData = new FormData();
    formData.append('file', file);
    if (options?.projectName) formData.append('project_name', options.projectName);
    if (options?.targetColumn) formData.append('target_column', options.targetColumn);
    formData.append('mode', options?.mode || 'suggest');

    const response = await fetch(`${API_BASE}/auto-ml`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to start Auto-ML: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Start batch processing for multiple CSV files
   * POST /api/v1/ai-agent/batch
   */
  async startBatch(files: File[], mode: 'suggest' | 'apply' = 'suggest') {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    formData.append('mode', mode);

    const response = await fetch(`${API_BASE}/batch`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to start batch: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Poll run status
   * GET /api/v1/ai-agent/status/{run_id}
   */
  async getRunStatus(runId: string) {
    const response = await fetch(`${API_BASE}/status/${runId}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch run status: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Diagnose failed job with AI
   * POST /api/v1/ai-agent/diagnose/{job_id}
   */
  async diagnoseJob(jobId: string) {
    const response = await fetch(`${API_BASE}/diagnose/${jobId}`, {
      method: 'POST',
    });

    if (!response.ok) {
      throw new Error(`Failed to diagnose job: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Get agent run history
   * GET /api/v1/ai-agent/history
   */
  async getHistory(limit?: number) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());

    const response = await fetch(`${API_BASE}/history${params.toString() ? `?${params.toString()}` : ''}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch history: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Get decisions for a specific run
   * GET /api/v1/ai-agent/runs/{run_id}/decisions
   */
  async getRunDecisions(runId: string) {
    const response = await fetch(`${API_BASE}/runs/${runId}/decisions`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch run decisions: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Get all code patches
   * GET /api/v1/ai-agent/patches
   */
  async getPatches(activeOnly?: boolean) {
    const params = new URLSearchParams();
    if (activeOnly) params.append('active_only', 'true');

    const response = await fetch(`${API_BASE}/patches${params.toString() ? `?${params.toString()}` : ''}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch patches: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * Deactivate a code patch
   * POST /api/v1/ai-agent/patches/{patch_id}/deactivate
   */
  async deactivatePatch(patchId: string) {
    const response = await fetch(`${API_BASE}/patches/${patchId}/deactivate`, {
      method: 'POST',
    });

    if (!response.ok) {
      throw new Error(`Failed to deactivate patch: ${response.statusText}`);
    }

    return response.json();
  },
};
