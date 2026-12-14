// The coupon box on the course price card. The code is checked by the backend (collection "coupons").
import { useState } from "react";
import { courseService } from "../services";

export function useCoupon(price) {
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
      const coupon = await courseService.checkCoupon(code);
      setDiscount(coupon.discountAmount);
      setCouponMessage({ text: coupon.message || `Coupon applied: ₹${coupon.discountAmount} off`, isError: false });
    } catch (error) {
      setDiscount(0);
      setCouponMessage({ text: error.message, isError: true });
    } finally {
      setChecking(false);
    }
  };

  return { currentPrice: Math.max(0, price - discount), couponCode, setCouponCode, couponMessage, handleApplyCoupon };
}
