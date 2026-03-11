import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

const AIChatbot = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Initial greeting
      addBotMessage(
        `Hello ${user?.name || 'there'}! 👋 I'm KAAGAPAY AI Assistant. I can help you with:\n\n` +
        `• Health symptom guidance\n` +
        `• OTC medicine recommendations\n` +
        `• When to seek medical care\n` +
        `• General health questions\n\n` +
        `⚠️ Note: I provide general guidance only. For serious symptoms, please visit your RHU immediately.`
      );
    }
  }, [isOpen]);

  const addBotMessage = (text) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      text,
      sender: 'bot',
      timestamp: new Date()
    }]);
  };

  const addUserMessage = (text) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      text,
      sender: 'user',
      timestamp: new Date()
    }]);
  };

  // Simple AI response logic (Rule-based system)
  const generateResponse = (message) => {
    const msg = message.toLowerCase();

    // Emergency keywords
    if (msg.includes('chest pain') || msg.includes('heart attack') || 
        msg.includes('difficulty breathing') || msg.includes('unconscious') ||
        msg.includes('severe bleeding') || msg.includes('seizure')) {
      return `🚨 EMERGENCY ALERT\n\nYour symptoms require IMMEDIATE medical attention!\n\n` +
             `Please:\n1. Call 911 or emergency services NOW\n` +
             `2. Go to the nearest hospital ER immediately\n` +
             `3. If alone, ask someone to accompany you\n\n` +
             `DO NOT WAIT - This could be life-threatening.`;
    }

    // Fever
    if (msg.includes('fever')) {
      return `🌡️ Fever Guidance:\n\n` +
             `**Mild Fever (37.5-38.5°C):**\n` +
             `• Rest and stay hydrated\n` +
             `• Paracetamol 500mg every 6 hours\n` +
             `• Lukewarm sponge bath\n\n` +
             `**High Fever (>38.5°C):**\n` +
             `• Take Paracetamol immediately\n` +
             `• Visit RHU if fever persists for 3+ days\n` +
             `• Seek immediate care if accompanied by:\n` +
             `  - Difficulty breathing\n  - Severe headache\n  - Rash\n  - Confusion\n\n` +
             `Monitor your temperature every 4 hours.`;
    }

    // Cough
    if (msg.includes('cough')) {
      return `🤧 Cough Management:\n\n` +
             `**Dry Cough:**\n` +
             `• Honey and lemon tea\n` +
             `• Dextromethorphan cough suppressant\n` +
             `• Stay hydrated\n\n` +
             `**Productive Cough:**\n` +
             `• Guaifenesin expectorant\n` +
             `• Steam inhalation\n` +
             `• Drink warm fluids\n\n` +
             `**See a doctor if:**\n` +
             `• Cough persists >2 weeks\n` +
             `• Blood in phlegm\n` +
             `• High fever with cough\n` +
             `• Difficulty breathing`;
    }

    // Headache
    if (msg.includes('headache') || msg.includes('head ache')) {
      return `🤕 Headache Relief:\n\n` +
             `**Tension Headache:**\n` +
             `• Paracetamol 500mg or Ibuprofen 400mg\n` +
             `• Rest in quiet, dark room\n` +
             `• Apply cold compress\n` +
             `• Neck/shoulder massage\n\n` +
             `**🚨 SEEK IMMEDIATE CARE if:**\n` +
             `• Sudden, severe "thunderclap" headache\n` +
             `• Headache with fever and stiff neck\n` +
             `• Vision changes or confusion\n` +
             `• Headache after head injury\n` +
             `• Worst headache of your life`;
    }

    // Stomach issues
    if (msg.includes('stomach') || msg.includes('diarrhea') || msg.includes('vomit')) {
      return `🤢 Stomach Issues:\n\n` +
             `**Mild Diarrhea:**\n` +
             `• Oral rehydration solution (ORS)\n` +
             `• BRAT diet (Banana, Rice, Applesauce, Toast)\n` +
             `• Loperamide for adults\n` +
             `• Avoid dairy and fatty foods\n\n` +
             `**Vomiting:**\n` +
             `• Sip clear fluids slowly\n` +
             `• Anti-emetic (Domperidone)\n` +
             `• Rest and avoid solid food initially\n\n` +
             `**Visit RHU if:**\n` +
             `• Severe dehydration (dry mouth, dark urine)\n` +
             `• Blood in stool or vomit\n` +
             `• Persistent for >2 days\n` +
             `• Severe abdominal pain`;
    }

    // Cold/Flu
    if (msg.includes('cold') || msg.includes('flu') || msg.includes('sipon')) {
      return `🤧 Cold/Flu Care:\n\n` +
             `**Self-Care:**\n` +
             `• Rest 7-8 hours daily\n` +
             `• Drink plenty of warm fluids\n` +
             `• Vitamin C 500mg daily\n` +
             `• Gargle with warm salt water\n\n` +
             `**OTC Medicines:**\n` +
             `• Paracetamol for fever/body aches\n` +
             `• Decongestant (Phenylephrine)\n` +
             `• Loratadine for runny nose\n\n` +
             `**Prevention:**\n` +
             `• Frequent handwashing\n` +
             `• Avoid crowded places\n` +
             `• Get flu vaccine annually\n\n` +
             `Symptoms should improve in 7-10 days.`;
    }

    // Wound care
    if (msg.includes('wound') || msg.includes('cut') || msg.includes('injury')) {
      return `🩹 Wound Care:\n\n` +
             `**Minor Cuts:**\n` +
             `1. Clean with soap and water\n` +
             `2. Apply antiseptic (Betadine/Alcohol)\n` +
             `3. Cover with clean bandage\n` +
             `4. Change dressing daily\n\n` +
             `**OTC Supplies:**\n` +
             `• Betadine solution\n` +
             `• Sterile gauze pads\n` +
             `• Medical tape\n` +
             `• Antibiotic ointment\n\n` +
             `**🚨 Go to RHU if:**\n` +
             `• Deep cut (may need stitches)\n` +
             `• Won't stop bleeding after 10 min\n` +
             `• Signs of infection (pus, swelling, red streaks)\n` +
             `• Tetanus shot needed (dirty wound)`;
    }

    // Hypertension
    if (msg.includes('blood pressure') || msg.includes('hypertension') || msg.includes('high blood')) {
      return `🩺 Blood Pressure Guidance:\n\n` +
             `**Normal:** <120/80 mmHg\n` +
             `**Elevated:** 120-129/<80 mmHg\n` +
             `**Stage 1 Hypertension:** 130-139/80-89 mmHg\n` +
             `**Stage 2 Hypertension:** ≥140/90 mmHg\n\n` +
             `**Lifestyle Changes:**\n` +
             `• Reduce salt intake (<2300mg/day)\n` +
             `• Exercise 30min daily\n` +
             `• Avoid smoking and alcohol\n` +
             `• Maintain healthy weight\n` +
             `• Stress management\n\n` +
             `**🚨 EMERGENCY (>180/120):**\n` +
             `• Seek immediate medical care\n` +
             `• May indicate hypertensive crisis\n\n` +
             `Visit your RHU for regular monitoring and medication.`;
    }

    // Diabetes
    if (msg.includes('diabetes') || msg.includes('sugar') || msg.includes('glucose')) {
      return `🩸 Diabetes Management:\n\n` +
             `**Blood Sugar Targets:**\n` +
             `• Fasting: 80-130 mg/dL\n` +
             `• After meals: <180 mg/dL\n` +
             `• HbA1c: <7%\n\n` +
             `**Daily Care:**\n` +
             `• Monitor blood sugar regularly\n` +
             `• Take medications as prescribed\n` +
             `• Healthy diet (low sugar, high fiber)\n` +
             `• Regular exercise\n` +
             `• Foot care daily\n\n` +
             `**🚨 Warning Signs:**\n` +
             `• Blood sugar <70 or >300 mg/dL\n` +
             `• Confusion, shakiness (hypoglycemia)\n` +
             `• Excessive thirst, frequent urination\n\n` +
             `Visit RHU monthly for monitoring and refills.`;
    }

    // General health
    if (msg.includes('hello') || msg.includes('hi') || msg.includes('help')) {
      return `Hello! 👋 I'm here to help with health guidance.\n\n` +
             `You can ask me about:\n` +
             `• Common symptoms (fever, cough, headache)\n` +
             `• OTC medicine recommendations\n` +
             `• When to seek medical care\n` +
             `• Chronic conditions management\n` +
             `• First aid guidance\n\n` +
             `What health concern can I help you with today?`;
    }

    // Appointment/Queue
    if (msg.includes('appointment') || msg.includes('queue') || msg.includes('schedule')) {
      return `📅 Appointments & Queue:\n\n` +
             `To book an appointment or join the queue:\n` +
             `1. Go to "Queue Management" page\n` +
             `2. Click "Add to Queue" button\n` +
             `3. Fill in your details and symptoms\n` +
             `4. You'll receive a queue number\n\n` +
             `Our AI will prioritize urgent cases automatically!\n\n` +
             `💡 Priority is given to:\n` +
             `• Emergency cases\n` +
             `• Senior citizens\n` +
             `• PWDs\n` +
             `• Pregnant women\n` +
             `• Patients with severe symptoms`;
    }

    // Default response
    return `I understand you're asking about "${message}".\n\n` +
           `While I try my best to help, I recommend:\n` +
           `1. For specific medical concerns, please consult with our healthcare staff\n` +
           `2. Visit your RHU for proper diagnosis\n` +
           `3. Call our hotline for urgent concerns\n\n` +
           `Is there anything else I can help clarify?`;
  };

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    // Add user message
    addUserMessage(inputMessage);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI thinking delay
    setTimeout(() => {
      const response = generateResponse(inputMessage);
      addBotMessage(response);
      setIsTyping(false);
    }, 1000);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      {/* Chatbot Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group"
        aria-label="Toggle AI Chatbot"
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <>
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
          </>
        )}
      </button>

      {/* Chatbot Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-40 w-96 h-[600px] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200 dark:border-gray-700">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 p-4 text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <span className="text-2xl">🤖</span>
              </div>
              <div>
                <h3 className="font-bold text-lg">KAAGAPAY AI</h3>
                <p className="text-xs text-emerald-100">Health Assistant • Online</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                    msg.sender === 'user'
                      ? 'bg-emerald-500 text-white rounded-br-none'
                      : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-bl-none shadow'
                  }`}
                >
                  <p className="text-sm whitespace-pre-line">{msg.text}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-gray-800 rounded-2xl rounded-bl-none px-4 py-3 shadow">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about symptoms, medicines..."
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-full focus:ring-2 focus:ring-emerald-500 dark:bg-gray-700 dark:text-white text-sm"
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim()}
                className="w-10 h-10 bg-emerald-500 text-white rounded-full hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
              ⚠️ AI guidance only • Not a substitute for professional medical advice
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatbot;
