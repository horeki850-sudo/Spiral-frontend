
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";

import api from "../api/axios";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(price));

export default function CartPage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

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

  useEffect(() => {
    fetchCart();
  }, []);

  const updateQuantity = async (item, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      setUpdating(true);
      setError("");

      await api.put(`/cart-items/${item.id}`, {
        quantity: newQuantity,
      });

      await fetchCart();
    } catch (err) {
      console.error("Failed to update quantity:", err);
      setError(
        err.response?.data?.message ||
        "Unable to update product quantity."
      );
    } finally {
      setUpdating(false);
    }
  };

  const removeItem = async (itemId) => {
    try {
      setUpdating(true);
      setError("");

      await api.delete(`/cart-items/${itemId}`);

      await fetchCart();
    } catch (err) {
      console.error("Failed to remove cart item:", err);
      setError("Unable to remove this product.");
    } finally {
      setUpdating(false);
    }
  };

  const cartItems = cart?.cart_items || [];

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.product?.price || 0) * Number(item.quantity),
    0
  );

  const shippingFee = cartItems.length > 0 ? 100 : 0;
  const tax = 0;
  const grandTotal = subtotal + shippingFee + tax;

  if (loading) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 8 }}>
        <CircularProgress />
        <Typography color="text.secondary">
          Loading your cart...
        </Typography>
      </Stack>
    );
  }

  return (
    <main className="page-container">
      <Typography variant="h4" component="h1" fontWeight={700} sx={{ mb: 3 }}>
        My Shopping Cart
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {cartItems.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: "center", py: 6 }}>
            <Typography variant="h6" gutterBottom>
              Your cart is empty
            </Typography>

            <Typography color="text.secondary" sx={{ mb: 3 }}>
              Add some products to your cart before checking out.
            </Typography>

            <Button
              variant="contained"
              onClick={() => navigate("/")}
            >
              Browse Products
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={3}>
          {cartItems.map((item) => (
            <Card key={item.id}>
              <CardContent>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={2}
                  alignItems={{ sm: "center" }}
                  justifyContent="space-between"
                >
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" fontWeight={600}>
                      {item.product?.name || "Product"}
                    </Typography>

                    <Typography color="text.secondary">
                      {formatPrice(item.product?.price || 0)} each
                    </Typography>

                    <Typography color="primary" fontWeight={600}>
                      Subtotal: {formatPrice(
                        Number(item.product?.price || 0) *
                        Number(item.quantity)
                      )}
                    </Typography>
                  </Box>

                  <Stack direction="row" alignItems="center">
                    <IconButton
                      aria-label="Decrease quantity"
                      disabled={updating || Number(item.quantity) <= 1}
                      onClick={() =>
                        updateQuantity(item, Number(item.quantity) - 1)
                      }
                    >
                      <RemoveIcon />
                    </IconButton>

                    <Typography sx={{ minWidth: 30, textAlign: "center" }}>
                      {item.quantity}
                    </Typography>

                    <IconButton
                      aria-label="Increase quantity"
                      disabled={
                        updating ||
                        Number(item.quantity) >= Number(item.product?.stock || 0)
                      }
                      onClick={() =>
                        updateQuantity(item, Number(item.quantity) + 1)
                      }
                    >
                      <AddIcon />
                    </IconButton>

                    <IconButton
                      color="error"
                      aria-label="Remove product"
                      disabled={updating}
                      onClick={() => removeItem(item.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Order Summary
              </Typography>

              <Stack spacing={1.5}>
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

              <Button
                fullWidth
                variant="contained"
                size="large"
                sx={{ mt: 3 }}
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
              </Button>
            </CardContent>
          </Card>
        </Stack>
      )}
    </main>
  );
}
