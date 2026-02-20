import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DollarSign, Users, MessageSquare, BarChart3, Zap, Shield, ArrowRight } from 'lucide-react';

const features = [
  { icon: DollarSign, title: 'Smart Splitting', desc: 'Split equally, by percentage, or exact amounts. Every scenario covered.', color: 'text-primary-500', bg: 'bg-primary-50 dark:bg-primary-500/10' },
  { icon: Users, title: 'Group Management', desc: 'Create groups for trips, home, or any occasion. Add and manage members easily.', color: 'text-pink-500', bg: 'bg-pink-50 dark:bg-pink-500/10' },
  { icon: MessageSquare, title: 'Real-time Chat', desc: 'Chat with your group in real-time. Typing indicators, message history, everything.', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
  { icon: BarChart3, title: 'Visual Analytics', desc: 'Beautiful charts showing monthly spending, categories, and group breakdowns.', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-500/10' },
  { icon: Zap, title: 'Smart Settlements', desc: 'Minimizes the number of transactions needed using an intelligent algorithm.', color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-500/10' },
  { icon: Shield, title: 'Secure & Private', desc: 'JWT authentication, rate limiting, and proper security headers keep your data safe.', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0d0d16]">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-[#0d0d16]/80 backdrop-blur-md border-b border-gray-100 dark:border-[#1e1e35]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-purple-600 rounded-xl flex items-center justify-center">
              <DollarSign size={16} className="text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">SplitEase</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost text-sm">Sign in</Link>
            <Link to="/register" className="btn-primary text-sm">Get started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 text-center relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary-400/8 rounded-full blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-500/10 rounded-full text-sm text-primary-600 dark:text-primary-400 font-medium mb-6">
            <Zap size={14} />
            Real-time expense splitting
          </div>

          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white leading-tight mb-6">
            Split expenses,<br />
            <span className="gradient-text">not friendships</span>
          </h1>

          <p className="text-xl text-gray-500 dark:text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            The modern way to split bills with friends. Track expenses, settle debts, and chat — all in one beautiful app.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-primary text-base px-8 py-4 flex items-center gap-2 justify-center">
              Get started for free
              <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="btn-secondary text-base px-8 py-4 flex items-center gap-2 justify-center">
              Sign in
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-gray-50 dark:bg-[#111120]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Everything you need</h2>
            <p className="text-gray-500 dark:text-gray-400 mt-3">Built for real people with real expenses</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, i) => (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="card p-6 hover:shadow-lg transition-shadow"
              >
                <div className={`w-12 h-12 rounded-xl ${feat.bg} flex items-center justify-center mb-4`}>
                  <feat.icon size={22} className={feat.color} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">{feat.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Ready to split smarter?
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8">
            Join thousands of people who've simplified their group finances.
          </p>
          <Link to="/register" className="btn-primary text-base px-10 py-4 inline-flex items-center gap-2">
            Create free account
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-[#1e1e35] py-8 px-6 text-center text-sm text-gray-400">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 bg-gradient-to-br from-primary-500 to-purple-600 rounded-lg flex items-center justify-center">
            <DollarSign size={12} className="text-white" />
          </div>
          <span className="font-semibold text-gray-700 dark:text-gray-300">SplitEase</span>
        </div>
        <p>Built with ❤️ · MERN Stack · Real-time · Production Ready</p>
      </footer>
    </div>
  );
}
