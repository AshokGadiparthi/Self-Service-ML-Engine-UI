/**
 * Floating AI Chat Component
 * Conversational AI assistant available on all screens
 */

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import {
  Sparkles,
  Send,
  X,
  Loader2,
  MessageSquare,
  Minimize2,
  Maximize2,
  Trash2,
} from 'lucide-react';
import { cn } from '../ui/utils';
import { useAIChat } from '../../../hooks/useAgent';
import type { ScreenType, LLMUsage } from '../../../services/agent/types';
import { motion, AnimatePresence } from 'motion/react';

interface FloatingAIChatProps {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  user_id?: string;
  use_llm?: LLMUsage;
  className?: string;
}

export function FloatingAIChat({
  screen,
  dataset_id,
  project_id,
  model_id,
  user_id,
  use_llm = 'always',
  className,
}: FloatingAIChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [question, setQuestion] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { conversation, loading, ask, clear, followUpQuestions, supportingInsights } = useAIChat({
    screen,
    dataset_id,
    project_id,
    model_id,
    user_id,
    use_llm,
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSend = () => {
    if (question.trim() && !loading) {
      ask(question);
      setQuestion('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFollowUp = (followUpQuestion: string) => {
    ask(followUpQuestion);
  };

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <Button
              size="lg"
              onClick={() => setIsOpen(true)}
              className="h-14 w-14 rounded-full shadow-lg bg-gradient-to-br from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              <Sparkles className="h-6 w-6" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.8 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={cn(
              'fixed z-50 shadow-2xl',
              isExpanded
                ? 'inset-4 md:inset-8'
                : 'bottom-6 right-6 w-96 h-[600px]',
              className
            )}
          >
            <Card className="h-full flex flex-col border-2 border-purple-200 shadow-2xl">
              {/* Header */}
              <CardHeader className="pb-3 bg-gradient-to-r from-purple-50 to-blue-50 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">ML Expert</p>
                      <p className="text-xs text-gray-600 font-normal">Ask anything about ML</p>
                    </div>
                  </CardTitle>

                  <div className="flex items-center gap-1">
                    {conversation.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clear}
                        className="h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsExpanded(!isExpanded)}
                      className="h-8 w-8 p-0"
                    >
                      {isExpanded ? (
                        <Minimize2 className="h-4 w-4" />
                      ) : (
                        <Maximize2 className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsOpen(false)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col p-0 min-h-0">
                {/* Messages */}
                <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                  {conversation.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-8">
                      <div className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center">
                        <MessageSquare className="h-8 w-8 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-2">
                          Ask the ML Expert
                        </p>
                        <p className="text-xs text-gray-500 max-w-xs">
                          Get instant answers about your data, models, and machine learning best
                          practices
                        </p>
                      </div>

                      {/* Example Questions */}
                      <div className="space-y-2 pt-4 w-full">
                        <p className="text-xs text-gray-600 font-medium">Try asking:</p>
                        <div className="space-y-2">
                          {getExampleQuestions(screen).map((q, index) => (
                            <button
                              key={index}
                              onClick={() => {
                                setQuestion(q);
                                inputRef.current?.focus();
                              }}
                              className="w-full text-left text-xs text-gray-600 hover:text-purple-600 hover:bg-purple-50 p-2 rounded-md transition-colors"
                            >
                              "{q}"
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {conversation.map((message, index) => (
                        <ChatMessage key={index} message={message} />
                      ))}

                      {/* Loading Indicator */}
                      {loading && (
                        <div className="flex items-start gap-3">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shrink-0">
                            <Sparkles className="h-4 w-4 text-white" />
                          </div>
                          <div className="flex-1 bg-gray-100 rounded-2xl p-3">
                            <div className="flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                              <span className="text-sm text-gray-600">Thinking...</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Follow-up Questions */}
                      {!loading && followUpQuestions.length > 0 && (
                        <div className="space-y-2 pt-2">
                          <p className="text-xs text-gray-600 font-medium">Suggested follow-ups:</p>
                          <div className="flex flex-wrap gap-2">
                            {followUpQuestions.map((q, index) => (
                              <Button
                                key={index}
                                variant="outline"
                                size="sm"
                                onClick={() => handleFollowUp(q)}
                                className="text-xs h-auto py-1.5 px-3 hover:bg-purple-50 hover:border-purple-300"
                              >
                                {q}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </ScrollArea>

                {/* Input */}
                <div className="p-4 border-t bg-gray-50">
                  <div className="flex items-end gap-2">
                    <Input
                      ref={inputRef}
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Ask anything about ML..."
                      disabled={loading}
                      className="flex-1 resize-none"
                    />
                    <Button
                      onClick={handleSend}
                      disabled={!question.trim() || loading}
                      size="sm"
                      className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shrink-0"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Powered by Claude AI • Context: {screen}
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ============================================================================
// CHAT MESSAGE COMPONENT
// ============================================================================

interface ChatMessageProps {
  message: { role: 'user' | 'assistant'; content: string };
}

function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex items-start gap-3', isUser && 'flex-row-reverse')}>
      {/* Avatar */}
      <div
        className={cn(
          'h-8 w-8 rounded-full flex items-center justify-center shrink-0',
          isUser
            ? 'bg-gray-200 text-gray-700'
            : 'bg-gradient-to-br from-purple-600 to-blue-600 text-white'
        )}
      >
        {isUser ? (
          <span className="text-sm font-semibold">U</span>
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
      </div>

      {/* Message Content */}
      <div
        className={cn(
          'flex-1 rounded-2xl p-3 max-w-[85%]',
          isUser
            ? 'bg-gradient-to-br from-purple-600 to-blue-600 text-white'
            : 'bg-gray-100 text-gray-800'
        )}
      >
        <div className="prose prose-sm max-w-none">
          {message.content.split('\n').map((line, index) => {
            // Handle markdown-style formatting
            if (line.startsWith('###')) {
              return (
                <h4 key={index} className={cn('font-semibold mb-1', isUser ? 'text-white' : 'text-gray-900')}>
                  {line.replace('###', '').trim()}
                </h4>
              );
            }
            if (line.startsWith('**') && line.endsWith('**')) {
              return (
                <p key={index} className={cn('font-semibold', isUser ? 'text-white' : 'text-gray-900')}>
                  {line.replace(/\*\*/g, '')}
                </p>
              );
            }
            if (line.startsWith('•') || line.startsWith('-')) {
              return (
                <li key={index} className={cn('ml-4', isUser ? 'text-white/90' : 'text-gray-700')}>
                  {line.replace(/^[•-]\s*/, '')}
                </li>
              );
            }
            if (line.trim()) {
              return (
                <p key={index} className={cn('mb-2', isUser ? 'text-white/90' : 'text-gray-700')}>
                  {line}
                </p>
              );
            }
            return <br key={index} />;
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getExampleQuestions(screen: ScreenType): string[] {
  const questions: Record<ScreenType, string[]> = {
    eda: [
      'How is my data quality?',
      'Which columns should I drop?',
      'Is there data leakage?',
    ],
    training: [
      'What algorithm should I use?',
      'How do I handle imbalanced data?',
      'What hyperparameters should I tune?',
    ],
    evaluation: [
      'Is my model overfitting?',
      'Why is precision low?',
      'Should I adjust the threshold?',
    ],
    deployment: [
      'Is my model ready for production?',
      'What monitoring should I set up?',
      'How do I detect drift?',
    ],
    dashboard: [
      'Show me project overview',
      'What needs my attention?',
      'How are my models performing?',
    ],
    data: [
      'How do I upload a dataset?',
      'What file formats are supported?',
      'Can I connect to a database?',
    ],
    mlflow: [
      'What is ML Flow?',
      'How does AutoML work?',
      'What algorithms are available?',
    ],
    registry: [
      'How do I version models?',
      'What is model registry?',
      'Can I compare model versions?',
    ],
    predictions: [
      'How do I make predictions?',
      'What is batch prediction?',
      'Can I download predictions?',
    ],
    monitoring: [
      'What metrics should I monitor?',
      'How do I detect model drift?',
      'When should I retrain?',
    ],
  };

  return questions[screen] || [
    'How can you help me?',
    'What can I do on this screen?',
    'Tell me about best practices',
  ];
}
