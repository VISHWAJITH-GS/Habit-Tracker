import { useState } from 'react';
import { Mic, Send, Sparkles, Loader2 } from 'lucide-react';
import './AgentInput.css';
import type { ParsedTask } from '../lib/gemini';
import { parseTaskIntent } from '../lib/gemini';
import { createTask } from '../lib/firestore';
import ConfirmationCard from './ConfirmationCard';

export default function AgentInput() {
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [parsedTask, setParsedTask] = useState<ParsedTask | null>(null);

  // MVP placeholder until auth is wired.
  const userId = 'demo-user-1';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    
    setIsProcessing(true);
    try {
      const result = await parseTaskIntent(input);
      setParsedTask(result);
      setInput('');
    } catch (error) {
      console.error("Agent Parse Error:", error);
      // Error is handled silently - parseTaskIntent always returns a valid ParsedTask
      // even if the API fails, it uses the fallback parser
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleRecording = () => setIsRecording(!isRecording);

  const handleConfirm = async () => {
    if (!parsedTask || isSaving) return;

    setIsSaving(true);
    try {
      await createTask(userId, parsedTask);
      alert('Saved to MongoDB: ' + parsedTask.title);
      setParsedTask(null);
    } catch (error) {
      console.error('Save to MongoDB API failed:', error);
      alert('Could not save to MongoDB. Check API server and MongoDB connection settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => setParsedTask(null);

  return (
    <>
      <ConfirmationCard 
        task={parsedTask} 
        onConfirm={handleConfirm} 
        onCancel={handleCancel} 
      />

      <div className="agent-container">
        <div className="agent-glow-bg"></div>
        <form className="agent-form" onSubmit={handleSubmit}>
          <div className={`agent-input-wrapper ${isProcessing ? 'processing' : ''}`}>
            {isProcessing ? (
              <Loader2 className="agent-icon-left text-accent animate-spin" size={18} />
            ) : (
              <Sparkles className="agent-icon-left text-accent" size={18} />
            )}
            
            <input
              type="text"
              className="agent-input"
              placeholder="E.g., Practice guitar for 30 mins tomorrow..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isProcessing}
            />
            
            <div className="agent-actions">
              {input.trim() ? (
                <button 
                  type="submit" 
                  className="btn-send animate-fade-in"
                  disabled={isProcessing}
                >
                  <div className="send-circle">
                    {isProcessing ? (
                      <div className="w-2 h-2 rounded-full bg-white opacity-50"></div>
                    ) : (
                      <Send size={16} color="white" className="send-icon" />
                    )}
                  </div>
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={toggleRecording}
                  className={`btn-mic ${isRecording ? 'recording' : ''}`}
                  disabled={isProcessing}
                >
                  <Mic size={20} />
                  {isRecording && <span className="recording-ping"></span>}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
