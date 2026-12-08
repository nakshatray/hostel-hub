import React from 'react';
import { motion } from 'framer-motion';
import { Users, FileText, Bed, IndianRupee, AlertCircle } from 'lucide-react';

function DashboardStats({ stats }) {
  const cards = [
    { title: 'Total Residents', value: stats.total_residents, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Applications', value: stats.total_applications, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-100' },
    { title: 'Available Beds', value: stats.beds.available, icon: Bed, color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Total Revenue', value: `₹${stats.revenue.toLocaleString()}`, icon: IndianRupee, color: 'text-emerald-600', bg: 'bg-emerald-100' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="glass-card p-6 flex items-center gap-5"
        >
          <div className={`w-14 h-14 rounded-2xl ${card.bg} flex items-center justify-center ${card.color}`}>
            <card.icon size={28} />
          </div>
          <div>
            <p className="text-slate-500 text-sm font-medium">{card.title}</p>
            <h3 className="text-2xl font-black text-slate-900">{card.value}</h3>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export default DashboardStats;
