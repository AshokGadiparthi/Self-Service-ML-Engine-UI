/**
 * AI Insights - Main Container with Sub-Navigation
 * Separates Command Center (actions) from Dashboard (analytics)
 */

import { useState } from 'react';
import { Brain, Activity, History } from 'lucide-react';
import { cn } from '../ui/utils';
import { AIAgentCommandCenter } from './AIAgentCommandCenter';
import { AIAgentDashboard } from './AIAgentDashboard';

export function AIInsights() {
  const [activeTab, setActiveTab] = useState<'command-center' | 'history'>('command-center');

  return (
    <div className="h-full bg-white flex flex-col">
      {/* Page Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="px-8 py-5">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">AI Insights</h1>
                <p className="text-sm text-gray-500">AI-powered analysis across your ML workflow</p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-medium text-green-700">System Healthy</span>
            </div>
          </div>

          {/* Sub-Navigation Tabs */}
          <nav className="flex gap-2">
            <button
              onClick={() => setActiveTab('command-center')}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all',
                activeTab === 'command-center'
                  ? 'bg-violet-50 text-violet-700 border border-violet-200'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Activity className="w-4 h-4" />
              Control Center
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all',
                activeTab === 'history'
                  ? 'bg-violet-50 text-violet-700 border border-violet-200'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <History className="w-4 h-4" />
              Analytics
            </button>
          </nav>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {activeTab === 'command-center' && <AIAgentCommandCenter />}
        {activeTab === 'history' && <AIAgentDashboard />}
      </div>
    </div>
  );
}