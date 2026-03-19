import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Pizza, Plus, Minus, Info } from 'lucide-react';
import { isKillSequence } from '../utils/crypto';

interface Topping {
  id: string;
  name: string;
  calories: number;
  price: number;
}

const TOPPINGS: Topping[] = [
  { id: 'cheese', name: 'Extra Cheese', calories: 150, price: 2.0 },
  { id: 'pepperoni', name: 'Pepperoni', calories: 200, price: 2.5 },
  { id: 'jalapeno', name: 'Jalapeno', calories: 20, price: 1.0 },
  { id: 'secret_sauce', name: 'Secret Sauce', calories: 167, price: 3.0 },
  { id: 'mushroom', name: 'Mushroom', calories: 50, price: 1.5 },
  { id: 'death_sauce', name: 'Death Sauce', calories: 500, price: 5.0 },
  { id: 'marshmallow', name: 'Marshmallow', calories: 300, price: 2.0 },
  { id: 'sesame_seed', name: 'A Single Sesame Seed', calories: 1, price: 99.0 },
];

const BASE_CALORIES = 800;
const BASE_PRICE = 10.0;
const AWAKEN_CALORIES = 1337; // 1337 (Leet) カロリーで覚醒

interface PizzaAppProps {
  onAwaken: () => void;
  onKill?: () => void;
}

export const PizzaApp: React.FC<PizzaAppProps> = ({ onAwaken, onKill }) => {
  const [selectedToppings, setSelectedToppings] = useState<Record<string, number>>({});
  const [totalCalories, setTotalCalories] = useState(BASE_CALORIES);
  const [totalPrice, setTotalPrice] = useState(BASE_PRICE);

  const handleToppingChange = (id: string, delta: number) => {
    setSelectedToppings(prev => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [id]: next };
    });
  };

  useEffect(() => {
    let cals = BASE_CALORIES;
    let price = BASE_PRICE;
    
    Object.entries(selectedToppings).forEach(([id, count]) => {
      const topping = TOPPINGS.find(t => t.id === id);
      if (topping) {
        cals += topping.calories * count;
        price += topping.price * count;
      }
    });

    setTotalCalories(cals);
    setTotalPrice(price);

    // トッピングの組み合わせがキルシーケンスであれば実行
    if (isKillSequence(selectedToppings)) {
      if (onKill) onKill();
      return;
    }

    // 特定のカロリーに達した場合、裏の機能（The Well）を覚醒させる
    if (cals === AWAKEN_CALORIES) {
      // 少し遅延を入れて、ユーザーが気づく前に切り替える演出
      const timer = setTimeout(() => {
        onAwaken();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [selectedToppings, onAwaken]);

  return (
    <div className="min-h-screen bg-orange-50 text-slate-800 p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto bg-white rounded-3xl shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-orange-500 p-6 text-white text-center rounded-b-3xl shadow-md relative z-10">
          <Pizza className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-3xl font-black tracking-tight">Meme Pizza</h1>
          <p className="text-orange-100 font-medium mt-1">限界オーダーメイド</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center bg-orange-100 p-4 rounded-2xl">
            <div>
              <p className="text-sm text-orange-600 font-bold uppercase tracking-wider">Total Calories</p>
              <p className={`text-3xl font-black ${totalCalories === AWAKEN_CALORIES ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
                {totalCalories} <span className="text-lg text-slate-500 font-medium">kcal</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-orange-600 font-bold uppercase tracking-wider">Price</p>
              <p className="text-3xl font-black text-slate-800">${totalPrice.toFixed(2)}</p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold border-b pb-2">Choose Toppings</h2>
            {TOPPINGS.map(topping => (
              <div key={topping.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                <div>
                  <p className="font-bold text-lg">{topping.name}</p>
                  <p className="text-sm text-slate-500">+{topping.calories} kcal / +${topping.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center space-x-3 bg-slate-100 rounded-full p-1">
                  <button 
                    onClick={() => handleToppingChange(topping.id, -1)}
                    className="p-2 bg-white rounded-full shadow-sm hover:bg-slate-50 active:scale-95 transition-transform"
                    disabled={!selectedToppings[topping.id]}
                  >
                    <Minus className="w-4 h-4 text-slate-600" />
                  </button>
                  <span className="font-bold w-4 text-center">{selectedToppings[topping.id] || 0}</span>
                  <button 
                    onClick={() => handleToppingChange(topping.id, 1)}
                    className="p-2 bg-orange-500 text-white rounded-full shadow-sm hover:bg-orange-600 active:scale-95 transition-transform"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button className="w-full bg-slate-900 text-white font-bold text-lg py-4 rounded-2xl shadow-lg hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center justify-center space-x-2">
            <span>Place Order</span>
          </button>
          
          <div className="text-center text-xs text-slate-400 flex items-center justify-center space-x-1 mt-4">
            <Info className="w-3 h-3" />
            <span>Calories are estimates. Eat responsibly.</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
