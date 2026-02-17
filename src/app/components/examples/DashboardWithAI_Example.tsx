/**
 * 🤖 AI-Enhanced Dashboard Example
 * Shows how to integrate GenAI ML Agent Engine into Dashboard
 */

import { useState } from 'react';
import { Button } from './ui/button';
import { Plus } from 'lucide-react';
import { AIInsightsSidebar } from './agent/AIInsightsSidebar';
import { FloatingAIChat } from './agent/FloatingAIChat';
import { useProject } from '../../contexts/ProjectContext';

export function DashboardWithAI() {
  const { currentProject } = useProject();
  const [showWizard, setShowWizard] = useState(false);

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      {/* Main Content - 70% */}
      <div className="flex-1 space-y-6 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Welcome to your AI-powered ML workspace
            </p>
          </div>
          <Button onClick={() => setShowWizard(true)} size="lg" className="gap-2">
            <Plus className="h-5 w-5" />
            New Project
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* ... your existing stats cards ... */}
        </div>

        {/* Projects List */}
        <div className="grid gap-4">
          {/* ... your existing projects ... */}
        </div>
      </div>

      {/* AI Insights Sidebar - 30% */}
      <div className="w-96 shrink-0">
        <AIInsightsSidebar
          screen="dashboard"
          project_id={currentProject?.id}
          use_llm="never"  // Fast, no cost for dashboard
          showReadiness={false}  // No readiness needed for dashboard
        />
      </div>

      {/* Floating AI Chat - Available everywhere */}
      <FloatingAIChat
        screen="dashboard"
        project_id={currentProject?.id}
      />
    </div>
  );
}
