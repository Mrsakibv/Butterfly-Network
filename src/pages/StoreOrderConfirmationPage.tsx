import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Coins,
  CreditCard,
  Loader2,
  Lock,
  Package,
  ShoppingCart,
} from 'lucide-react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { supabase } from '../lib/supabase';
import { useRouter } from '../hooks/useRouter';

interface PendingStoreOrder {
  productId: string;
  username: string;
  coinPayment: boolean;
  promoCode: string | null;
  paymentMethod: string | null;
  transactionId: string | null;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  currency: string;
}

interface StoreProduct {
  id: string;
  name: string;
  image_url: string | null;
  category: string | null;
  price: number;
  coin_price: number | null;
  currency: string;
}

interface CreatedOrder {
  order_id: string;
  order_number: string;
  product_name: string;
  player_username: string;
  original_amount: number;
  discount_amount: number;
  final_amount: number;
  new_balance?: number;
}

const HOLD_DURATION_MS = 3200;
const PENDING_ORDER_KEY = 'pendingStoreOrder';

const formatPrice = (amount: number, currency: string) => {
  const symbol = currency === 'BDT' || currency === '৳' ? '৳' : currency;
  return `${symbol} ${Number(amount).toLocaleString()}`;
};

const readPendingOrder = (): PendingStoreOrder | null => {
  const rawOrder = sessionStorage.getItem(PENDING_ORDER_KEY);
  if (!rawOrder) return null;

  try {
    const value: unknown = JSON.parse(rawOrder);
    if (!value || typeof value !== 'object') return null;

    const order = value as Partial<PendingStoreOrder>;
    if (
      typeof order.productId !== 'string' ||
      typeof order.username !== 'string' ||
      typeof order.coinPayment !== 'boolean' ||
      typeof order.originalPrice !== 'number' ||
      typeof order.discountAmount !== 'number' ||
      typeof order.finalPrice !== 'number' ||
      typeof order.currency !== 'string'
    ) {
      return null;
    }

    return {
      productId: order.productId,
      username: order.username,
      coinPayment: order.coinPayment,
      promoCode: typeof order.promoCode === 'string' ? order.promoCode : null,
      paymentMethod: typeof order.paymentMethod === 'string' ? order.paymentMethod : null,
      transactionId: typeof order.transactionId === 'string' ? order.transactionId : null,
      originalPrice: order.originalPrice,
      discountAmount: order.discountAmount,
      finalPrice: order.finalPrice,
      currency: order.currency,
    };
  } catch (error) {
    console.error('Unable to read pending store order:', error);
    return null;
  }
};

export const StoreOrderConfirmationPage: React.FC = () => {
  const { navigate } = useRouter();
  const [pendingOrder] = useState(readPendingOrder);
  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const holdFrameRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = 'Confirm Order | Butterfly Minecraft Store';

    if (!pendingOrder) {
      setLoading(false);
      setError('Your checkout details expired. Please start checkout again.');
      return;
    }

    let cancelled = false;
    const loadProduct = async () => {
      const { data, error: productError } = await supabase
        .from('store_products')
        .select('id, name, image_url, category, price, coin_price, currency')
        .eq('id', pendingOrder.productId)
        .eq('is_active', true)
        .maybeSingle();

      if (cancelled) return;

      if (productError) {
        console.error('Order confirmation product lookup failed:', productError);
        setError('Unable to load your order details. Please try again.');
      } else if (!data) {
        setError('This product is no longer available.');
      } else {
        setProduct(data as StoreProduct);
      }

      setLoading(false);
    };

    void loadProduct();
    return () => {
      cancelled = true;
    };
  }, [pendingOrder]);

  useEffect(() => {
    if (!createdOrder) return;

    confetti({
      particleCount: 65,
      spread: 72,
      startVelocity: 28,
      origin: { y: 0.62 },
      colors: ['#a855f7', '#8b5cf6', '#22c55e', '#ffffff'],
      disableForReducedMotion: true,
    });
  }, [createdOrder]);

  useEffect(() => {
    return () => {
      if (holdFrameRef.current !== null) {
        window.cancelAnimationFrame(holdFrameRef.current);
      }
    };
  }, []);

  const createOrder = async () => {
    if (!pendingOrder || !product || placingOrder) return;

    setError(null);
    setPlacingOrder(true);

    try {
      const { data, error: orderError } = pendingOrder.coinPayment
        ? await supabase.rpc('purchase_store_product_with_coins', {
            p_player_username: pendingOrder.username,
            p_product_id: product.id,
          })
        : await supabase.rpc('create_store_order', {
            p_player_username: pendingOrder.username,
            p_product_id: product.id,
            p_promo_code: pendingOrder.promoCode,
            p_payment_method: pendingOrder.paymentMethod,
            p_transaction_id: pendingOrder.transactionId,
          });

      if (orderError) {
        console.error('Create order error:', orderError);
        setError(orderError.message || 'Unable to create order.');
        return;
      }

      const order = (Array.isArray(data) ? data[0] : data) as CreatedOrder | null;
      if (!order) {
        setError('Order was not created.');
        return;
      }

      setCreatedOrder(order);
      sessionStorage.removeItem(PENDING_ORDER_KEY);

      try {
        const { data: authData } = await supabase.auth.getUser();
        const currentUser = authData?.user;
        if (currentUser?.id && order.order_number) {
          const finalAmount = Number(order.final_amount || 0);
          const message = pendingOrder.coinPayment
            ? `🦋 Store Purchase Completed — ${order.product_name} for Minecraft username ${order.player_username}. ${order.order_number} was paid with Butterfly Coins and is awaiting delivery.`
            : finalAmount === 0
              ? `🎁 Free Order Created — ${order.product_name} for Minecraft username ${order.player_username}. Order ${order.order_number} was completed with a 100% discount.`
              : `🛒 Order Created — ${order.product_name} for Minecraft username ${order.player_username}. Order ${order.order_number} has been submitted and payment verification is pending.`;

          const { error: notificationError } = await supabase
            .from('notifications')
            .insert({
              recipient_id: currentUser.id,
              actor_id: currentUser.id,
              type: 'system',
              post_id: null,
              message,
            });

          if (notificationError) {
            console.error('Order notification error:', notificationError);
          }
        }
      } catch (notificationError) {
        console.error('Order notification exception:', notificationError);
      }
    } catch (orderError) {
      console.error('Order creation error:', orderError);
      setError('Something went wrong while creating the order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const cancelHold = () => {
    if (holdFrameRef.current !== null) {
      window.cancelAnimationFrame(holdFrameRef.current);
      holdFrameRef.current = null;
    }

    holdStartRef.current = null;
    setHolding(false);
    setHoldProgress(0);
  };

  const startHold = () => {
    if (placingOrder || createdOrder || holdStartRef.current !== null) return;

    holdStartRef.current = performance.now();
    setHolding(true);
    setHoldProgress(0);

    const updateHold = (now: number) => {
      if (holdStartRef.current === null) return;

      const progress = Math.min(((now - holdStartRef.current) / HOLD_DURATION_MS) * 100, 100);
      setHoldProgress(progress);

      if (progress >= 100) {
        holdFrameRef.current = null;
        holdStartRef.current = null;
        setHolding(false);
        void createOrder();
        return;
      }

      holdFrameRef.current = window.requestAnimationFrame(updateHold);
    };

    holdFrameRef.current = window.requestAnimationFrame(updateHold);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-28 pb-20">
        <div className="mx-auto flex max-w-2xl items-center justify-center px-4 py-24 text-slate-400">
          <Loader2 className="mr-3 h-5 w-5 animate-spin text-purple-400" />
          Loading order details...
        </div>
      </div>
    );
  }

  if (createdOrder) {
    const isPaidWithCoins = pendingOrder?.coinPayment;
    const isFreeOrder = Number(createdOrder.final_amount) === 0;

    return (
      <div className="min-h-screen px-4 pb-20 pt-28">
        <motion.section
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-green-500/20 bg-white/[0.03]"
        >
          <div className="border-b border-white/10 bg-green-500/5 p-8 text-center">
            <motion.div
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-green-400/20 bg-green-500/10"
            >
              <CheckCircle2 className="h-8 w-8 text-green-400" />
            </motion.div>
            <h1 className="mt-5 text-3xl font-black text-white">Order confirmed!</h1>
            <p className="mt-2 text-sm text-slate-400">Your order has been submitted successfully.</p>
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Order number</p>
              <p className="mt-2 font-mono text-xl font-black text-purple-300">{createdOrder.order_number}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                <p className="text-xs text-slate-500">Minecraft username</p>
                <p className="mt-1 font-semibold text-white">{createdOrder.player_username}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                <p className="text-xs text-slate-500">Product</p>
                <p className="mt-1 font-semibold text-white">{createdOrder.product_name}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex justify-between text-sm text-slate-400">
                <span>Original amount</span>
                <span className="text-white">{formatPrice(Number(createdOrder.original_amount), pendingOrder?.currency || 'BDT')}</span>
              </div>
              <div className="mt-3 flex justify-between text-sm text-slate-400">
                <span>Discount</span>
                <span className="text-green-400">-{formatPrice(Number(createdOrder.discount_amount), pendingOrder?.currency || 'BDT')}</span>
              </div>
              <div className="my-4 h-px bg-white/10" />
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Total</span>
                <span className="text-xl font-black text-purple-300">{formatPrice(Number(createdOrder.final_amount), pendingOrder?.currency || 'BDT')}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex items-start gap-3">
                {isPaidWithCoins ? (
                  <Coins className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                ) : isFreeOrder ? (
                  <Package className="mt-0.5 h-5 w-5 shrink-0 text-green-400" />
                ) : (
                  <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
                )}
                <div>
                  <p className="font-bold text-white">
                    {isPaidWithCoins ? 'Paid with Butterfly Coins' : isFreeOrder ? 'Free order' : 'Payment verification pending'}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    {isPaidWithCoins
                      ? 'Coins were deducted securely. Your order is ready for automatic delivery.'
                      : isFreeOrder
                        ? 'Your 100% discount order has been created successfully.'
                        : 'Your payment details have been submitted. Delivery follows payment verification.'}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigate('/store')}
              className="w-full rounded-xl bg-white px-5 py-3.5 text-sm font-black text-black transition-transform hover:scale-[1.01]"
            >
              Back to Minecraft Store
            </button>
          </div>
        </motion.section>
      </div>
    );
  }

  if (!pendingOrder || !product || error) {
    return (
      <div className="min-h-screen px-4 pb-20 pt-28">
        <div className="mx-auto max-w-xl rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <CircleAlert className="mx-auto h-8 w-8 text-red-400" />
          <h1 className="mt-4 text-xl font-bold text-white">Confirmation unavailable</h1>
          <p className="mt-2 text-sm text-red-300/80">{error || 'Order details could not be loaded.'}</p>
          <button
            onClick={() => navigate('/store')}
            className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-bold text-black"
          >
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 pb-20 pt-24">
      <div className="pointer-events-none fixed left-1/2 top-20 -z-10 h-[420px] w-[700px] -translate-x-1/2 rounded-full bg-purple-600/10 blur-[150px]" />
      <div className="mx-auto max-w-2xl">
        <button
          onClick={() => navigate(`/store/checkout?product=${encodeURIComponent(product.id)}${pendingOrder.coinPayment ? '&payment=coins' : ''}`)}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Checkout
        </button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-3xl border border-purple-500/20 bg-white/[0.03]"
        >
          <div className="border-b border-white/10 bg-purple-500/[0.06] p-7 text-center sm:p-9">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/20 bg-purple-500/10">
              <Lock className="h-6 w-6 text-purple-300" />
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-purple-300">Final step</p>
            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">Confirm your order</h1>
            <p className="mt-3 text-sm text-slate-400">Review everything, then press and hold to place your order.</p>
          </div>

          <div className="space-y-5 p-5 sm:p-8">
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5">
              {product.image_url ? (
                <img src={product.image_url} alt="" className="h-16 w-16 rounded-xl border border-white/10 object-cover" />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10">
                  <Package className="h-7 w-7 text-purple-300" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-purple-300">{product.category || 'Store'}</p>
                <h2 className="mt-1 truncate text-lg font-bold text-white">{product.name}</h2>
                <p className="mt-1 text-sm text-slate-400">For Minecraft username <span className="font-semibold text-white">{pendingOrder.username}</span></p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex justify-between text-sm text-slate-400">
                <span>Subtotal</span>
                <span className="text-white">{formatPrice(pendingOrder.originalPrice, pendingOrder.currency)}</span>
              </div>
              {pendingOrder.discountAmount > 0 && (
                <div className="mt-3 flex justify-between text-sm text-slate-400">
                  <span>Discount{pendingOrder.promoCode ? ` (${pendingOrder.promoCode})` : ''}</span>
                  <span className="text-green-400">-{formatPrice(pendingOrder.discountAmount, pendingOrder.currency)}</span>
                </div>
              )}
              <div className="my-4 h-px bg-white/10" />
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Total</span>
                <span className="text-2xl font-black text-purple-300">{formatPrice(pendingOrder.finalPrice, pendingOrder.currency)}</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-xs text-slate-500">Payment method</p>
                <p className="mt-1 font-semibold text-white">
                  {pendingOrder.coinPayment ? 'Butterfly Coins' : pendingOrder.paymentMethod || 'Free order'}
                </p>
              </div>
              {!pendingOrder.coinPayment && !pendingOrder.paymentMethod ? null : (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <p className="text-xs text-slate-500">Transaction reference</p>
                  <p className="mt-1 truncate font-mono text-sm font-semibold text-white">
                    {pendingOrder.coinPayment ? 'Secure wallet payment' : pendingOrder.transactionId}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-purple-500/15 bg-purple-500/[0.04] p-4 text-sm leading-6 text-slate-400">
              Hold the button below for 3 seconds. Let go early to cancel. Your order will only be submitted after the hold completes.
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>
            )}

            <button
              type="button"
              onPointerDown={(event) => {
                event.preventDefault();
                startHold();
              }}
              onPointerUp={cancelHold}
              onPointerLeave={cancelHold}
              onPointerCancel={cancelHold}
              onContextMenu={(event) => event.preventDefault()}
              onKeyDown={(event) => {
                if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
                  event.preventDefault();
                  startHold();
                }
              }}
              onKeyUp={(event) => {
                if (event.key === ' ' || event.key === 'Enter') {
                  event.preventDefault();
                  cancelHold();
                }
              }}
              disabled={placingOrder}
              aria-label={holding ? `Confirming order, ${Math.round(holdProgress)} percent` : 'Press and hold for 3 seconds to place order'}
              className="relative flex min-h-14 w-full touch-none items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-purple-600 to-violet-500 px-5 py-4 text-sm font-black text-white shadow-[0_15px_40px_rgba(124,58,237,0.2)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_50px_rgba(124,58,237,0.35)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <span className="absolute inset-y-0 left-0 bg-white/20 transition-[width] duration-75" style={{ width: `${holdProgress}%` }} />
              <span className="relative z-10 flex items-center gap-2">
                {placingOrder ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Placing Order...
                  </>
                ) : holding ? (
                  <>
                    <Lock className="h-4 w-4" />
                    Keep Holding · {Math.max(1, Math.ceil((100 - holdProgress) * HOLD_DURATION_MS / 100 / 1000))}s
                  </>
                ) : pendingOrder.coinPayment ? (
                  <>
                    <Coins className="h-4 w-4" />
                    Hold 3s to Pay & Confirm
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" />
                    Hold 3s to Place Order
                  </>
                )}
              </span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
