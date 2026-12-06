import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, Minus, Plus, ShoppingBag, Trash2, UtensilsCrossed } from 'lucide-react';
import { useCinevora } from '../context/CinevoraContext';
import type { FoodCategory } from '../core/types';
import { formatInr } from '../lib/api';

const FOOD_CATEGORIES: Array<'All' | FoodCategory> = [
  'All',
  'Popcorn',
  'Beverages',
  'Nachos',
  'Burgers',
  'Sandwiches',
  'French Fries',
  'Pizza',
  'Snacks',
  'Combo Meals',
  'Desserts',
];

export const FoodDrinksPage: React.FC = () => {
  const { foodProducts, draft, setDraft, navigate, showToast } = useCinevora();
  const [activeCategory, setActiveCategory] = useState<'All' | FoodCategory>('All');
  const [secondsLeft, setSecondsLeft] = useState<number>(300);

  // Live 5-minute seat-lock countdown timer
  useEffect(() => {
    if (!draft) return;
    const tick = () => {
      const rem = Math.max(0, Math.floor((draft.lockExpiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        showToast('Your 5-minute seat lock expired. Please re-select seats.', 'error');
        navigate(`/seats/${encodeURIComponent(draft.show.id)}`);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [draft, navigate, showToast]);

  const filtered = useMemo(
    () =>
      activeCategory === 'All'
        ? foodProducts
        : foodProducts.filter((f) => f.category === activeCategory),
    [foodProducts, activeCategory],
  );

  const cartItems = draft?.foodItems ?? [];
  const foodTotal = cartItems.reduce((sum, item) => sum + item.priceInr * item.quantity, 0);

  const getQty = (productId: string) =>
    cartItems.find((i) => i.productId === productId)?.quantity ?? 0;

  const updateQuantity = (productId: string, delta: number) => {
    const product = foodProducts.find((p) => p.id === productId);
    if (!product || !product.inStock) return;

    if (!draft) {
      showToast('Select a movie show & seats first to attach food to your booking.', 'info');
      navigate('/movies');
      return;
    }

    setDraft((prev) => {
      if (!prev) return prev;
      const existing = prev.foodItems.find((i) => i.productId === productId);
      let nextItems = [...prev.foodItems];
      if (!existing && delta > 0) {
        nextItems.push({
          productId: product.id,
          name: product.name,
          priceInr: product.priceInr,
          quantity: 1,
        });
      } else if (existing) {
        const nextQty = existing.quantity + delta;
        if (nextQty <= 0) {
          nextItems = nextItems.filter((i) => i.productId !== productId);
        } else {
          nextItems = nextItems.map((i) =>
            i.productId === productId ? { ...i, quantity: Math.min(20, nextQty) } : i,
          );
        }
      }
      return { ...prev, foodItems: nextItems };
    });
  };

  const removeProduct = (productId: string) => {
    if (!draft) return;
    setDraft((prev) =>
      prev ? { ...prev, foodItems: prev.foodItems.filter((i) => i.productId !== productId) } : prev,
    );
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-8 pb-28 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Lock Timer */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-[#F5C518]">
            <UtensilsCrossed className="h-3.5 w-3.5" />
            <span>20 Fresh Cinema Snacks Across 10 Categories</span>
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            Food & Drinks Ordering
          </h1>
          {draft && (
            <p className="mt-1 text-xs text-white/60">
              {draft.movie.title} · Seats {draft.selectedSeats.map((s) => s.code).join(', ')} ·{' '}
              {draft.theatre.name}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {draft && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F5C518]/35 bg-[#18181F] px-3.5 py-2 text-xs font-mono text-[#F5C518] tabular-nums">
              <Clock className="h-4 w-4" />
              <span>Seats Locked: {mins}:{secs}</span>
            </div>
          )}

          {draft && (
            <button
              type="button"
              onClick={() => navigate('/summary')}
              className="rounded-lg border border-white/15 bg-[#18181F] px-4 py-2 text-xs font-semibold text-white/85 hover:text-white cursor-pointer"
            >
              Skip Food & Continue
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FOOD_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeCategory === cat
                ? 'bg-[#E50914] text-white'
                : 'border border-white/10 bg-[#18181F] text-white/70 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 20 Food Product Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((item) => {
          const qty = getQty(item.id);
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#18181F]"
            >
              <div>
                {/* Product Visual */}
                <div
                  className="relative h-36 w-full overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 75% 25%, ${item.accentTone}35, #121218 75%)`,
                  }}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col justify-between p-4">
                      <span className="text-[11px] font-medium text-white/60">{item.category}</span>
                      <div className="flex items-end justify-between">
                        <span className="font-display text-lg font-bold text-white/90">
                          {item.name}
                        </span>
                        <span className="font-mono text-[11px] text-white/50">{item.calories}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-white">{item.name}</h2>
                    <span className="font-mono text-sm font-bold text-[#F5C518] tabular-nums shrink-0">
                      {formatInr(item.priceInr)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">{item.description}</p>
                  <p className="mt-2 text-[11px] text-white/45">
                    {item.category} · Veg · {item.calories}
                    {!item.inStock && ' · Out of Stock'}
                  </p>
                </div>
              </div>

              <div className="border-t border-white/8 px-4 py-3">
                {!item.inStock ? (
                  <span className="block py-1.5 text-center text-xs font-medium text-white/40">
                    Currently Unavailable
                  </span>
                ) : qty === 0 ? (
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, 1)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#24242C] py-2 text-xs font-semibold text-white hover:bg-[#E50914] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#101014] p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-bold text-white tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded bg-[#22C55E] text-[#101014] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProduct(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-white/50 hover:bg-white/10 hover:text-[#E50914] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Sticky Bottom Cart Bar when booking draft is active */}
      {draft && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/12 bg-[#14141A]/96 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <ShoppingBag className="h-5 w-5 text-[#F5C518]" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Food & Drinks: {cartItems.reduce((s, i) => s + i.quantity, 0)} item(s) ·{' '}
                  <span className="font-mono text-[#F5C518] tabular-nums">{formatInr(foodTotal)}</span>
                </p>
                <p className="text-[11px] text-white/55">
                  Tickets: {draft.selectedSeats.map((s) => s.code).join(', ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/summary')}
              className="flex items-center gap-2 rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white hover:bg-[#C80812] cursor-pointer"
            >
              <span>Proceed to Booking Summary</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
