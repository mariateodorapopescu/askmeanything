# Se construiește din rădăcina proiectului (vezi compose.prod.yml), ca să vadă și deploy/.

# Pasul 1: construim site-ul Angular cu Node.
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
RUN npx ng build

# Pasul 2: imaginea finală are doar Nginx și fișierele gata construite (fără Node, mult mai mică).
FROM nginx:1.27-alpine
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
