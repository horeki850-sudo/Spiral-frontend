
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardMedia,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";
import {
  Link as RouterLink,
  useNavigate,
  useParams,
} from "react-router-dom";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(price));

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setProduct(null);
        setMessage("");

        const [productResponse, categoriesResponse] =
          await Promise.all([
            api.get(`/products/${id}`),
            api.get("/categories"),
          ]);

        const productData = productResponse.data.data;
        const categories = categoriesResponse.data.data;

        const category = categories.find(
          (item) =>
            Number(item.id) === Number(productData.category_id)
        );

        if (active) {
          setProduct({
            ...productData,
            category: category?.name || "Uncategorized",
            image: "https://placehold.co/600x400?text=Product",
          });
        }
      } catch (err) {
        console.error("Failed to load product:", err);

        if (active) {
          if (err.response?.status === 404) {
            setError("Product not found.");
          } else {
            setError(
              "Unable to load product details. Please check your Laravel server."
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      active = false;
    };
  }, [id]);

  // Add selected product to the shopping cart.
  const handleAddToCart = async () => {
    try {
      setAdding(true);
      setMessage("");
      setError("");

      const cartResponse = await api.get("/carts");
      const carts = cartResponse.data.data || [];

      let cart;

      if (carts.length > 0) {
        cart = carts[0];
      } else {
        const newCartResponse = await api.post("/carts");
        cart = newCartResponse.data.data;
      }

      await api.post("/cart-items", {
        cart_id: cart.id,
        product_id: product.id,
        quantity: 1,
      });

      setMessage(`${product.name} was added to your cart!`);
    } catch (err) {
      console.error("Failed to add product to cart:", err);

      setError(
        err.response?.data?.message ||
        "Unable to add this product to your cart."
      );
    } finally {
      setAdding(false);
    }
  };

  // Buy only the selected product without changing the cart.
  const handleBuyNow = () => {
    navigate("/checkout", {
      state: {
        buyNowProduct: product,
      },
    });
  };

  return (
    <main className="page-container">
      <Button component={RouterLink} to="/" sx={{ mb: 2 }}>
        ← Back to products
      </Button>

      {loading ? (
        <Stack alignItems="center" spacing={2} sx={{ py: 6 }}>
          <CircularProgress />
          <Typography color="text.secondary">
            Loading product details...
          </Typography>
        </Stack>
      ) : error && !product ? (
        <Alert severity="error">{error}</Alert>
      ) : product ? (
        <Card
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "1fr 1fr",
            },
            overflow: "hidden",
          }}
        >
          <CardMedia
            component="img"
            image={product.image}
            alt={product.name}
            sx={{
              height: { xs: 260, md: "100%" },
              minHeight: 320,
              objectFit: "cover",
            }}
          />

          <Stack
            spacing={2}
            sx={{
              p: { xs: 2.5, md: 4 },
              alignItems: "flex-start",
            }}
          >
            <Typography color="text.secondary">
              {product.category}
            </Typography>

            <Typography variant="h4" component="h1">
              {product.name}
            </Typography>

            <Typography variant="h5" color="primary">
              {formatPrice(product.price)}
            </Typography>

            <Typography>
              Product Code: {product.product_code}
            </Typography>

            <Typography>
              Stock: {product.stock}
            </Typography>

            <Typography>
              {product.description || "No description provided."}
            </Typography>

            {message && (
              <Alert severity="success">{message}</Alert>
            )}

            {error && (
              <Alert severity="error">{error}</Alert>
            )}

            {!isAdmin && (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ width: "100%" }}
              >
                <Button
                  variant="contained"
                  onClick={handleAddToCart}
                  disabled={
                    adding || Number(product.stock) < 1
                  }
                >
                  {adding
                    ? "Adding..."
                    : Number(product.stock) < 1
                    ? "Out of Stock"
                    : "Add to Cart"}
                </Button>

                <Button
                  variant="outlined"
                  color="success"
                  onClick={handleBuyNow}
                  disabled={
                    adding || Number(product.stock) < 1
                  }
                >
                  Buy Now
                </Button>
              </Stack>
            )}

            <Button
              component={RouterLink}
              to="/"
              variant="outlined"
            >
              Return to catalog
            </Button>
          </Stack>
        </Card>
      ) : null}
    </main>
  );
}
