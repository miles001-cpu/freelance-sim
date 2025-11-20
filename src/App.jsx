import React, { useState, useEffect, useRef } from 'react';
import { 
  Mail, 
  MessageSquare, 
  Code, 
  Terminal, 
  Clock, 
  Shield, 
  Award, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Send, 
  ChevronRight,
  User,
  Briefcase,
  TrendingUp,
  Cpu
} from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';

/**
 * FREELANCE SJT SIMULATOR
 * Based on the "Strategic Architecture of High-Fidelity Situational Judgment Ecosystems"
 * * Features:
 * - Simulated OS Environment (Email, Chat, Code)
 * - Branching Narrative Logic
 * - Real-time Competency Scoring
 * - Post-Assessment Analytics (Spider Graph)
 */

// --- 1. DATA STRUCTURES (Section 3.2.1) ---

const INITIAL_SCORES = {
  scopeManagement: 50,
  clientTrust: 50,
  resilience: 50,
  ethics: 50,
  cashFlow: 50
};

// The Scenario Graph (Branching Logic)
const SCENARIO_TREE = {
  'root': {
    id: 'root',
    app: 'email',
    sender: 'Steve (Client)',
    subject: 'URGENT: Quick changes before launch?',
    timestamp: 'Today, 4:45 PM',
    avatar: 'bg-blue-500',
    body: `Hey! Love the staging site. It looks great.
    
I just realized we completely forgot the "About the Team" page and a "Testimonials" section. 
    
Can you pop those in real quick before we go live tomorrow morning? I know the contract said 5 pages, but this shouldn't take long, right?
    
Thanks,
Steve`,
    options: [
      {
        id: 'pushover',
        text: "Sure thing, Steve! I'll pull an all-nighter and get those done for free.",
        style: 'passive',
        impact: { scopeManagement: -20, clientTrust: 15, resilience: -10, cashFlow: 0 },
        nextId: 'pushover_consequence'
      },
      {
        id: 'aggressor',
        text: "No. The contract clearly states 5 pages. If you want more, you have to pay.",
        style: 'aggressive',
        impact: { scopeManagement: 20, clientTrust: -30, resilience: 0, cashFlow: 0 },
        nextId: 'aggressor_consequence'
      },
      {
        id: 'professional',
        text: "I'm glad you like the site! I can definitely add those. Since they are outside our 5-page scope, I'll send a quick quote. It might push launch to Wednesday—let me know.",
        style: 'assertive',
        impact: { scopeManagement: 20, clientTrust: 10, resilience: 10, cashFlow: 10 },
        nextId: 'professional_consequence'
      }
    ]
  },
  'pushover_consequence': {
    id: 'pushover_consequence',
    app: 'chat',
    sender: 'Steve (Client)',
    timestamp: 'Next Day, 9:00 AM',
    avatar: 'bg-blue-500',
    body: "Thanks for doing that! Since you were so quick with the pages, I also noticed the font looks weird on my iPad. Can you change the whole font family real quick? Also, my cousin wants a logo tweak.",
    context: "SYSTEM ALERT: Client has detected weak boundaries. 'Scope Creep' probability increased to 90%.",
    options: [
      {
        id: 'pushover_collapse',
        text: "Okay... I guess I can try to fix the font.",
        impact: { scopeManagement: -30, resilience: -20, clientTrust: 5 },
        nextId: 'burnout_fail'
      },
      {
        id: 'recover_boundaries',
        text: "Steve, I was happy to help with the pages as a favor, but font changes are a major revision. We need to pause and discuss a maintenance contract.",
        impact: { scopeManagement: 15, resilience: 10, clientTrust: -5 },
        nextId: 'recovery_success'
      }
    ]
  },
  'aggressor_consequence': {
    id: 'aggressor_consequence',
    app: 'email',
    sender: 'Steve (Client)',
    subject: 'Re: URGENT: Quick changes before launch?',
    timestamp: 'Today, 5:10 PM',
    avatar: 'bg-blue-500',
    body: `Wow. Okay. 
    
I didn't realize you were going to be like that over a couple of small pages. I'm forwarding this to my accounting team—we might need to review the final milestone payment if the site isn't "complete" in my eyes.`,
    context: "SYSTEM ALERT: Client is defensive. Payment risk detected.",
    options: [
      {
        id: 'fight_back',
        text: "The site IS complete based on the spec. Read the contract.",
        impact: { clientTrust: -40, ethics: 0, cashFlow: -50 },
        nextId: 'fired_fail'
      },
      {
        id: 'deescalate',
        text: "Steve, I apologize if that was blunt. I want to launch successfully too. Let's hop on a call to prioritize what's essential for tomorrow.",
        impact: { clientTrust: 15, resilience: 20, scopeManagement: 5 },
        nextId: 'recovery_success'
      }
    ]
  },
  'professional_consequence': {
    id: 'professional_consequence',
    app: 'chat',
    sender: 'Steve (Client)',
    timestamp: 'Today, 5:05 PM',
    avatar: 'bg-blue-500',
    body: "Makes sense. I don't want to delay launch though. Let's launch with the 5 pages tomorrow, and I'll approve the quote for the extra pages for next week.",
    context: "SUCCESS: Boundary respected. Revenue opportunity created.",
    options: [
      {
        id: 'finish_strong',
        text: "Perfect plan. I'm queuing up the deployment now. I'll send the invoice for Phase 2 on Monday.",
        impact: { clientTrust: 10, cashFlow: 20, scopeManagement: 10 },
        nextId: 'win_scenario'
      }
    ]
  },
  'burnout_fail': { type: 'ending', result: 'fail', title: 'Burnout & Resentment', desc: 'You avoided conflict but created an unsustainable work environment. The client now views your time as free.' },
  'fired_fail': { type: 'ending', result: 'fail', title: 'Project Cancelled', desc: 'Being technically right doesn\'t matter if the client refuses to pay. Aggression destroyed the relationship.' },
  'recovery_success': { type: 'ending', result: 'pass', title: 'Recovered', desc: 'It was rocky, but you managed to re-establish boundaries and salvage the project.' },
  'win_scenario': { type: 'ending', result: 'pass', title: 'The Professional', desc: 'Textbook freelance management. You maintained scope, kept the client happy, and generated upsell revenue.' }
};

// --- 2. COMPONENTS ---

const WindowFrame = ({ title, icon: Icon, children, isActive, onClick, color = "bg-gray-800" }) => (
  <div 
    onClick={onClick}
    className={`transition-all duration-300 absolute inset-0 flex flex-col rounded-lg overflow-hidden shadow-2xl border border-gray-700/50 ${isActive ? 'z-20 scale-100 opacity-100' : 'z-0 scale-95 opacity-0 pointer-events-none'}`}
    style={{ backgroundColor: '#1e1e1e' }} // Dark IDE Theme
  >
    {/* Title Bar */}
    <div className={`h-10 ${color} flex items-center px-4 justify-between shrink-0`}>
      <div className="flex items-center space-x-2 text-gray-200">
        <Icon size={16} />
        <span className="text-sm font-medium font-mono">{title}</span>
      </div>
      <div className="flex space-x-2">
        <div className="w-3 h-3 rounded-full bg-red-500/50" />
        <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
        <div className="w-3 h-3 rounded-full bg-green-500/50" />
      </div>
    </div>
    {/* Content */}
    <div className="flex-1 overflow-hidden flex flex-col relative">
      {children}
    </div>
  </div>
);

const EmailClient = ({ node, onOptionSelect }) => (
  <div className="flex flex-col h-full bg-gray-900 text-gray-100 font-sans">
    {/* Email Header */}
    <div className="p-6 border-b border-gray-800 bg-gray-900">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-12 h-12 rounded-full ${node.avatar} flex items-center justify-center text-xl font-bold text-white`}>
            {node.sender[0]}
          </div>
          <div>
            <h3 className="font-bold text-lg text-white">{node.sender}</h3>
            <p className="text-sm text-gray-400">{node.timestamp}</p>
          </div>
        </div>
        <div className="text-xs bg-gray-800 px-2 py-1 rounded border border-gray-700 text-gray-400">Inbox</div>
      </div>
      <h2 className="text-xl font-bold mb-2">{node.subject}</h2>
    </div>

    {/* Email Body */}
    <div className="flex-1 p-6 overflow-y-auto whitespace-pre-line text-gray-300 leading-relaxed">
      {node.body}
    </div>

    {/* Options / Reply Area */}
    <div className="p-4 bg-gray-800 border-t border-gray-700">
      <p className="text-xs text-gray-500 mb-3 uppercase tracking-wider font-bold">Select Response Strategy:</p>
      <div className="grid gap-3">
        {node.options.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onOptionSelect(opt)}
            className="text-left p-4 rounded bg-gray-700 hover:bg-gray-600 border border-gray-600 hover:border-blue-500 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-200 group-hover:text-white">{opt.text}</span>
              <ChevronRight size={16} className="text-gray-500 group-hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>
        ))}
      </div>
    </div>
  </div>
);

const ChatClient = ({ node, onOptionSelect }) => (
  <div className="flex flex-col h-full bg-gray-900 text-gray-100">
    {/* Chat Header */}
    <div className="h-14 border-b border-gray-800 flex items-center px-4 bg-gray-800">
      <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
      <span className="font-bold">{node.sender}</span>
    </div>

    {/* Chat History */}
    <div className="flex-1 p-4 overflow-y-auto space-y-4">
      <div className="flex items-start space-x-2">
        <div className={`w-8 h-8 rounded full ${node.avatar} shrink-0`} />
        <div className="bg-gray-800 p-3 rounded-lg rounded-tl-none text-sm text-gray-200 max-w-[80%] shadow-sm">
          {node.body}
        </div>
      </div>
      
      {node.context && (
        <div className="flex justify-center my-4">
          <div className="bg-yellow-900/30 border border-yellow-700/50 text-yellow-500 text-xs px-3 py-1 rounded-full flex items-center">
            <AlertTriangle size={12} className="mr-1" /> {node.context}
          </div>
        </div>
      )}
    </div>

    {/* Input Area (Options) */}
    <div className="p-3 border-t border-gray-800 bg-gray-800/50">
      <div className="grid gap-2">
        {node.options.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onOptionSelect(opt)}
            className="text-left p-3 text-sm bg-gray-700 hover:bg-blue-600 rounded transition-colors text-gray-200"
          >
            "{opt.text}"
          </button>
        ))}
      </div>
    </div>
  </div>
);

const CodeIDE = () => (
  <div className="h-full bg-[#1e1e1e] text-gray-300 font-mono text-sm p-4 overflow-hidden flex flex-col">
    <div className="flex space-x-4 mb-4 text-xs border-b border-gray-700 pb-2">
      <span className="text-blue-400 border-b-2 border-blue-400 pb-2">App.js</span>
      <span className="text-gray-500">styles.css</span>
      <span className="text-gray-500">package.json</span>
    </div>
    <div className="flex-1 overflow-auto opacity-50">
      <div className="text-green-400">{'// Project: Client Launch V1'}</div>
      <div className="text-purple-400">import</div> <div className="text-yellow-300 inline">React</div> <div className="text-purple-400 inline">from</div> <div className="text-green-300 inline">'react'</div>;
      <br />
      <div className="text-blue-400 mt-2">const</div> <div className="text-yellow-300 inline">App</div> = () ={'>'} {'{'}
      <div className="pl-4">
        <div className="text-gray-500">{'/* TODO: Add About Page (Not in Scope) */'}</div>
        <div className="text-pink-400">return</div> (
        <div className="pl-4">
           {'<'}div className="text-green-300"{'>'}"app-container"{'>'}
        </div>
        <div className="pl-8">
           {'<'}Header /{'>'}
           <br />
           {'<'}HeroSection /{'>'}
           <br />
           {'<'}Footer /{'>'}
        </div>
        <div className="pl-4">
           {'<'}/div{'>'}
        </div>
        )
      </div>
      {'}'}
    </div>
    <div className="mt-4 pt-2 border-t border-gray-700 text-xs text-gray-500 flex justify-between">
      <span>Ln 42, Col 18</span>
      <span>UTF-8</span>
      <span>JavaScript React</span>
    </div>
  </div>
);

const ResultBadge = ({ scores, result }) => {
  const data = [
    { subject: 'Scope', A: scores.scopeManagement, fullMark: 100 },
    { subject: 'Trust', A: scores.clientTrust, fullMark: 100 },
    { subject: 'Resilience', A: scores.resilience, fullMark: 100 },
    { subject: 'Ethics', A: scores.ethics, fullMark: 100 },
    { subject: 'Cash Flow', A: scores.cashFlow, fullMark: 100 },
  ];

  return (
    <div className="h-full bg-gray-900 text-white flex flex-col items-center justify-center p-8 text-center">
      <div className="mb-6 relative">
        <div className={`absolute inset-0 blur-xl opacity-20 ${result === 'pass' ? 'bg-green-500' : 'bg-red-500'}`}></div>
        {result === 'pass' ? (
          <Award size={80} className="text-yellow-400 relative z-10" />
        ) : (
          <XCircle size={80} className="text-red-400 relative z-10" />
        )}
      </div>
      
      <h2 className="text-3xl font-bold mb-2">{result === 'pass' ? 'Certified Professional' : 'Certification Failed'}</h2>
      <p className="text-gray-400 max-w-md mb-8">
        {result === 'pass' 
          ? "You demonstrated high-fidelity situational judgment. Your ability to balance client needs with business boundaries is top-tier." 
          : "While your technical skills may be strong, your situational judgment exposed the project to scope creep or conflict."}
      </p>

      <div className="w-full max-w-md h-64 bg-gray-800 rounded-xl p-4 mb-8 border border-gray-700">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
            <PolarGrid stroke="#4b5563" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name="Competency"
              dataKey="A"
              stroke={result === 'pass' ? "#10b981" : "#ef4444"}
              fill={result === 'pass' ? "#10b981" : "#ef4444"}
              fillOpacity={0.4}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <button 
        onClick={() => window.location.reload()}
        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium transition-colors flex items-center"
      >
        <Terminal size={18} className="mr-2" />
        Restart Simulation
      </button>
    </div>
  );
};

// --- 3. MAIN SIMULATOR APP ---

export default function FreelanceSimulator() {
  const [currentNodeId, setCurrentNodeId] = useState('root');
  const [scores, setScores] = useState(INITIAL_SCORES);
  const [history, setHistory] = useState([]);
  const [activeApp, setActiveApp] = useState('email');
  const [showIntro, setShowIntro] = useState(true);

  const currentNode = SCENARIO_TREE[currentNodeId];
  const isEnding = currentNode?.type === 'ending';

  useEffect(() => {
    // Auto-switch app context based on incoming message type
    if (currentNode && !isEnding) {
      setActiveApp(currentNode.app);
    }
  }, [currentNode, isEnding]);

  const handleOptionSelect = (option) => {
    // 1. Update Scores
    const newScores = { ...scores };
    Object.keys(option.impact).forEach(key => {
      newScores[key] = Math.max(0, Math.min(100, newScores[key] + option.impact[key]));
    });
    setScores(newScores);

    // 2. Add to History
    setHistory([...history, { nodeId: currentNodeId, optionId: option.id }]);

    // 3. Advance Node
    if (option.nextId) {
      setCurrentNodeId(option.nextId);
    }
  };

  if (showIntro) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-4">
        <div className="max-w-2xl w-full">
          <div className="mb-8 flex justify-center">
            <div className="h-16 w-16 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
              <Briefcase size={32} className="text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-center mb-4 tracking-tight">Freelance SJT Protocol</h1>
          <p className="text-gray-400 text-center mb-8 text-lg">
            High-Fidelity Simulation • Market Analysis • Psychometric Engineering
          </p>
          
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 shadow-2xl">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
              <Cpu size={20} className="mr-2 text-blue-400" />
              Simulation Parameters
            </h3>
            <div className="space-y-4 text-gray-300 mb-8">
              <p>You are entering a <strong>Scenario Based Assessment</strong> designed to measure:</p>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <li className="flex items-center p-3 bg-gray-800 rounded border border-gray-700">
                  <TrendingUp size={18} className="mr-2 text-green-400" /> Scope Management
                </li>
                <li className="flex items-center p-3 bg-gray-800 rounded border border-gray-700">
                  <Shield size={18} className="mr-2 text-purple-400" /> Ethical Integrity
                </li>
                <li className="flex items-center p-3 bg-gray-800 rounded border border-gray-700">
                  <MessageSquare size={18} className="mr-2 text-yellow-400" /> Crisis Communication
                </li>
                <li className="flex items-center p-3 bg-gray-800 rounded border border-gray-700">
                  <User size={18} className="mr-2 text-pink-400" /> Client Resilience
                </li>
              </ul>
            </div>
            <button 
              onClick={() => setShowIntro(false)}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-lg transition-all shadow-lg hover:shadow-blue-900/50"
            >
              Initialize Simulation Engine
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isEnding) {
    return <ResultBadge scores={scores} result={currentNode.result} />;
  }

  return (
    <div className="h-screen w-screen bg-[url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop')] bg-cover bg-center overflow-hidden flex flex-col">
      {/* OS Top Bar */}
      <div className="h-8 bg-gray-900/90 backdrop-blur border-b border-gray-700 flex items-center px-4 justify-between z-50 shrink-0">
        <div className="flex space-x-4">
          <span className="font-bold text-gray-100 text-xs tracking-wider">FL_OS v2.4</span>
          <span className="text-gray-400 text-xs">File</span>
          <span className="text-gray-400 text-xs">Edit</span>
          <span className="text-gray-400 text-xs">View</span>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center text-xs text-gray-300 bg-gray-800 px-2 py-1 rounded">
            <Clock size={12} className="mr-1" /> 16:45
          </div>
          <div className="flex items-center text-xs text-green-400 bg-green-900/30 px-2 py-1 rounded border border-green-800">
            Active Session
          </div>
        </div>
      </div>

      {/* Desktop Area */}
      <div className="flex-1 relative p-4 sm:p-8 flex items-center justify-center">
        
        {/* BACKGROUND APPS (Visual Noise) */}
        <div className="absolute top-10 left-10 w-64 h-48 bg-gray-800 rounded-lg shadow-2xl border border-gray-700 opacity-20 rotate-[-6deg] pointer-events-none overflow-hidden hidden md:block">
           <div className="h-6 bg-gray-700 w-full mb-2"></div>
           <div className="p-2 space-y-2">
             <div className="h-2 bg-gray-600 w-3/4 rounded"></div>
             <div className="h-2 bg-gray-600 w-1/2 rounded"></div>
           </div>
        </div>

        {/* DYNAMIC APP WINDOW */}
        <div className="w-full max-w-4xl h-[80vh] relative shadow-2xl">
          
          {/* EMAIL APP */}
          <WindowFrame 
            title="Mail - Inbox (1)" 
            icon={Mail} 
            isActive={activeApp === 'email'}
            color="bg-gray-900"
          >
            <EmailClient node={currentNode} onOptionSelect={handleOptionSelect} />
          </WindowFrame>

          {/* CHAT APP */}
          <WindowFrame 
            title="Slack - #general" 
            icon={MessageSquare} 
            isActive={activeApp === 'chat'}
            color="bg-[#3F0E40]" // Slack purple-ish
          >
            <ChatClient node={currentNode} onOptionSelect={handleOptionSelect} />
          </WindowFrame>

          {/* CODE IDE (Decorational but clickable) */}
          <WindowFrame
             title="VS Code - Project/Main"
             icon={Code}
             isActive={false} // Always background for this demo
             color="bg-[#007acc]"
          >
             <CodeIDE />
          </WindowFrame>

        </div>

        {/* Dock */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900/80 backdrop-blur-md p-3 rounded-2xl border border-gray-700 flex space-x-4 shadow-2xl z-50">
           <button className={`p-3 rounded-xl transition-all ${activeApp === 'email' ? 'bg-gray-700 scale-110 shadow-lg ring-1 ring-white/20' : 'hover:bg-gray-800 hover:scale-105'}`}>
             <Mail size={24} className="text-blue-400" />
           </button>
           <button className={`p-3 rounded-xl transition-all ${activeApp === 'chat' ? 'bg-gray-700 scale-110 shadow-lg ring-1 ring-white/20' : 'hover:bg-gray-800 hover:scale-105'}`}>
             <MessageSquare size={24} className="text-green-400" />
           </button>
           <button className="p-3 rounded-xl hover:bg-gray-800 hover:scale-105 transition-all">
             <Code size={24} className="text-blue-500" />
           </button>
           <div className="w-px h-8 bg-gray-700 mx-2 self-center"></div>
           <button className="p-3 rounded-xl hover:bg-gray-800 hover:scale-105 transition-all opacity-50">
             <Terminal size={24} className="text-gray-400" />
           </button>
        </div>

      </div>
    </div>
  );
}
