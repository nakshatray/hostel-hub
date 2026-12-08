import React from 'react';
import { motion } from 'framer-motion';
import { User, Bed } from 'lucide-react';

function OccupancyVisuals({ occupancyMap }) {
  if (!occupancyMap || occupancyMap.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-slate-500">No rooms found to display occupancy.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black">Room Occupancy</h1>
        <div className="flex gap-4 text-sm font-medium">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-100 border border-green-300 rounded" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-brand-100 border border-brand-300 rounded" />
            <span>Occupied</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {occupancyMap.map((room) => (
          <motion.div
            key={room.room_number}
            whileHover={{ y: -5 }}
            className="glass-card p-6"
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">Room {room.room_number}</h3>
                <p className="text-sm text-slate-500">{room.room_type}</p>
              </div>
              <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">
                {room.beds.filter(b => b.is_occupied).length}/{room.beds.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {room.beds.map((bed) => (
                <div
                  key={bed.bed_number}
                  className={`p-4 rounded-2xl border-2 transition-all duration-300 ${
                    bed.is_occupied
                      ? 'bg-brand-50 border-brand-200'
                      : 'bg-green-50 border-green-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      bed.is_occupied ? 'bg-brand-600 text-white' : 'bg-green-600 text-white'
                    }`}>
                      <Bed size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Bed {bed.bed_number}</p>
                      <p className={`font-bold truncate max-w-[100px] ${
                        bed.is_occupied ? 'text-brand-700' : 'text-green-700'
                      }`}>
                        {bed.is_occupied ? (
                          <span title={bed.resident_name}>{bed.resident_name}</span>
                        ) : (
                          'Empty'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default OccupancyVisuals;
