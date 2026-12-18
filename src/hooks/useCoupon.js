// The coupon box on the course price card. The code is checked by the backend (collection "coupons").
import { useState } from "react";
import { courseService } from "../services";

// course: the course number, so a code limited to other courses (e.g. a MIRP-only code) is refused here too
export function useCoupon(price, course) {
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState({ text: "", isError: false });
  const [checking, setChecking] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (checking) return;
    const code = couponCode.trim();
    if (!code) {
      setDiscount(0);
      setCouponMessage({ text: "Please enter a coupon code", isError: true });
      return;
    }
    setChecking(true);
    try {
      const coupon = await courseService.checkCoupon(code, course);
      // a % code (PAYMENT_COUPONS) or ₹ off (an Admin coupon)
      const off = coupon.percentOff ? Math.round((price * coupon.percentOff) / 100) : Math.round(Number(coupon.discountAmount) || 0);
      setDiscount(off);
      setCouponMessage({ text: coupon.message || (coupon.percentOff ? `Coupon applied: ${coupon.percentOff}% off` : `Coupon applied: ₹${off} off`), isError: false });
    } catch (error) {
      setDiscount(0);
      setCouponMessage({ text: error.message, isError: true });
    } finally {
      setChecking(false);
    }
  };

  return { currentPrice: Math.max(0, price - discount), couponCode, setCouponCode, couponMessage, handleApplyCoupon };
}
