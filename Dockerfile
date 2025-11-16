# Frontend multi-stage build for Vite React app
FROM node:20-alpine AS builder
WORKDIR /app

# Install deps
COPY package*.json ./
RUN npm ci

# Copy sources
COPY . .

# Build-time environment variables for Vite (optional)
ARG VITE_PAYMENT_RECEIVER
ARG VITE_CHAIN_ID_HEX
ARG VITE_TREASURY_ADDRESS
ARG VITE_USDC_ADDRESS
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_PAYMENT_RECEIVER=$VITE_PAYMENT_RECEIVER \
    VITE_CHAIN_ID_HEX=$VITE_CHAIN_ID_HEX \
    VITE_TREASURY_ADDRESS=$VITE_TREASURY_ADDRESS \
    VITE_USDC_ADDRESS=$VITE_USDC_ADDRESS \
    VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

# Build static assets
RUN npm run build

# Serve via Nginx
FROM nginx:alpine AS runtime
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 5173
CMD ["nginx", "-g", "daemon off;"]