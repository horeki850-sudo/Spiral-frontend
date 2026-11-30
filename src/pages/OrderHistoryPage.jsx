
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Stack,
  Typography,
  Chip,
  Button,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

import api from "../api/axios";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(price));

const formatDate = (date) =>
  new Date(date).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const getStatusColor = (status) => {
  switch (status) {
    case "completed":
      return "success";
    case "processing":
      return "info";
    case "shipped":
      return "primary";
    case "cancelled":
      return "error";
    default:
      return "warning";
  }
};

export default function OrderHistoryPage() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/orders");

        setOrders(response.data.data || []);
      } catch (err) {
        console.error("Failed to load orders:", err);
        setError("Unable to load your order history. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  if (loading) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 8 }}>
        <CircularProgress />
        <Typography color="text.secondary">
          Loading your orders...
        </Typography>
      </Stack>
    );
  }

  return (
    <main className="page-container">
      <Typography
        variant="h4"
        component="h1"
        fontWeight={700}
        sx={{ mb: 3 }}
      >
        My Orders
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {!error && orders.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: "center", py: 6 }}>
            <Typography variant="h6" gutterBottom>
              You haven't placed any orders yet.
            </Typography>

            <Typography color="text.secondary" sx={{ mb: 3 }}>
              Your completed purchases will appear here.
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
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ sm: "center" }}
                  spacing={1}
                >
                  <Box>
                    <Typography variant="h6" fontWeight={700}>
                      Order #{order.id}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {formatDate(order.created_at)}
                    </Typography>
                  </Box>

                  <Chip
                    label={order.status.toUpperCase()}
                    color={getStatusColor(order.status)}
                  />
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Typography fontWeight={700} gutterBottom>
                  Purchased Products
                </Typography>

                <Stack spacing={2}>
                  {(order.order_items || []).map((item) => (
                    <Box key={item.id}>
                      <Typography fontWeight={600}>
                        {item.product?.name || "Product"}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        Quantity: {item.quantity} ×{" "}
                        {formatPrice(item.price)}
                      </Typography>

                      <Typography fontWeight={600}>
                        {formatPrice(item.quantity * item.price)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography>Subtotal</Typography>
                    <Typography>{formatPrice(order.subtotal)}</Typography>
                  </Stack>

                  <Stack direction="row" justifyContent="space-between">
                    <Typography>Shipping Fee</Typography>
                    <Typography>
                      {formatPrice(order.shipping_fee)}
                    </Typography>
                  </Stack>

                  <Stack direction="row" justifyContent="space-between">
                    <Typography>Tax</Typography>
                    <Typography>{formatPrice(order.tax)}</Typography>
                  </Stack>

                  <Divider />

                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="h6" fontWeight={700}>
                      Grand Total
                    </Typography>

                    <Typography
                      variant="h6"
                      fontWeight={700}
                      color="primary"
                    >
                      {formatPrice(order.grand_total)}
                    </Typography>
                  </Stack>
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Typography variant="body2">
                  **Shipping Address:** {order.shipping_address}
                </Typography>

                <Typography variant="body2">
                  **Contact Number:** {order.contact_number}
                </Typography>

                <Typography variant="body2">
                  **Payment Method:** {order.payment_method}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </main>
  );
}
