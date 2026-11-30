
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";

import api from "../api/axios";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(price));

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Product passed from the Buy Now button.
  const buyNowProduct = location.state?.buyNowProduct || null;

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [shippingAddress, setShippingAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");

  useEffect(() => {
    // Buy Now does not need to load the customer's cart.
    if (buyNowProduct) {
      setLoading(false);
      return;
    }

    const fetchCart = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/carts");
        const carts = response.data.data || [];

        setCart(carts.length > 0 ? carts[0] : null);
      } catch (err) {
        console.error("Failed to load cart:", err);
        setError("Unable to load your cart. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchCart();
  }, [buyNowProduct]);

  const cartItems = cart?.cart_items || [];

  // Use only the selected product for Buy Now.
  const checkoutItems = buyNowProduct
    ? [
        {
          id: buyNowProduct.id,
          product: buyNowProduct,
          quantity: 1,
        },
      ]
    : cartItems;

  const subtotal = checkoutItems.reduce(
    (total, item) =>
      total +
      Number(item.product?.price || 0) * Number(item.quantity),
    0
  );

  const shippingFee = checkoutItems.length > 0 ? 100 : 0;
  const tax = 0;
  const grandTotal = subtotal + shippingFee + tax;

  const handleCheckout = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const orderDetails = {
        shipping_address: shippingAddress,
        contact_number: contactNumber,
        payment_method: paymentMethod,
      };

      let response;

      if (buyNowProduct) {
        // Buy Now: purchase only the selected product.
        response = await api.post("/orders/buy-now", {
          ...orderDetails,
          product_id: buyNowProduct.id,
          quantity: 1,
        });
      } else {
        // Normal checkout: purchase all items in the cart.
        response = await api.post("/orders", orderDetails);
      }

      navigate("/orders", {
        state: {
          order: response.data.data,
        },
      });
    } catch (err) {
      console.error("Checkout failed:", err);

      const validationErrors = err.response?.data?.errors;

      if (validationErrors) {
        const firstError = Object.values(validationErrors)[0]?.[0];
        setError(firstError || "Please check your checkout information.");
      } else {
        setError(
          err.response?.data?.message ||
          "Unable to complete your order. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 8 }}>
        <CircularProgress />
        <Typography color="text.secondary">
          Loading checkout...
        </Typography>
      </Stack>
    );
  }

  if (!checkoutItems.length) {
    return (
      <main className="page-container">
        <Alert severity="info" sx={{ mb: 2 }}>
          Your cart is empty. Add products before checking out.
        </Alert>

        <Button variant="contained" onClick={() => navigate("/")}>
          Browse Products
        </Button>
      </main>
    );
  }

  return (
    <main className="page-container">
      <Typography variant="h4" component="h1" fontWeight={700} sx={{ mb: 3 }}>
        {buyNowProduct ? "Buy Now Checkout" : "Checkout"}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "1.5fr 1fr",
          },
          gap: 3,
          alignItems: "start",
        }}
      >
        <Card>
          <CardContent>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Delivery Information
            </Typography>

            <Box component="form" onSubmit={handleCheckout}>
              <Stack spacing={2}>
                <TextField
                  label="Shipping Address"
                  value={shippingAddress}
                  onChange={(event) =>
                    setShippingAddress(event.target.value)
                  }
                  placeholder="Enter your complete delivery address"
                  multiline
                  rows={3}
                  required
                  fullWidth
                />

                <TextField
                  label="Contact Number"
                  value={contactNumber}
                  onChange={(event) =>
                    setContactNumber(event.target.value)
                  }
                  placeholder="e.g. 09123456789"
                  required
                  fullWidth
                  inputProps={{ maxLength: 30 }}
                />

                <TextField
                  select
                  label="Payment Method"
                  value={paymentMethod}
                  onChange={(event) =>
                    setPaymentMethod(event.target.value)
                  }
                  fullWidth
                  required
                >
                  <MenuItem value="cash_on_delivery">
                    Cash on Delivery
                  </MenuItem>
                </TextField>

                <Alert severity="info">
                  Payment is recorded as Cash on Delivery. No online payment
                  is processed by this checkout.
                </Alert>

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={submitting}
                >
                  {submitting ? "Placing Order..." : "Place Order"}
                </Button>

                <Button
                  variant="outlined"
                  onClick={() =>
                    navigate(buyNowProduct ? `/products/${buyNowProduct.id}` : "/cart")
                  }
                  disabled={submitting}
                >
                  {buyNowProduct ? "Back to Product" : "Back to Cart"}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Order Summary
            </Typography>

            <Stack spacing={2}>
              {checkoutItems.map((item) => (
                <Box key={item.id}>
                  <Typography fontWeight={600}>
                    {item.product?.name || "Product"}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Quantity: {item.quantity} ×{" "}
                    {formatPrice(item.product?.price || 0)}
                  </Typography>

                  <Typography fontWeight={600}>
                    {formatPrice(
                      Number(item.product?.price || 0) *
                      Number(item.quantity)
                    )}
                  </Typography>
                </Box>
              ))}

              <Divider />

              <Stack direction="row" justifyContent="space-between">
                <Typography>Subtotal</Typography>
                <Typography>{formatPrice(subtotal)}</Typography>
              </Stack>

              <Stack direction="row" justifyContent="space-between">
                <Typography>Shipping Fee</Typography>
                <Typography>{formatPrice(shippingFee)}</Typography>
              </Stack>

              <Stack direction="row" justifyContent="space-between">
                <Typography>Tax</Typography>
                <Typography>{formatPrice(tax)}</Typography>
              </Stack>

              <Divider />

              <Stack direction="row" justifyContent="space-between">
                <Typography variant="h6" fontWeight={700}>
                  Grand Total
                </Typography>

                <Typography variant="h6" color="primary" fontWeight={700}>
                  {formatPrice(grandTotal)}
                </Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </main>
  );
}
