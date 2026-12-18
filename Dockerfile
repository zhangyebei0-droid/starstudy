# 阶段 1：构建（只在构建时需要 Node，产物是纯静态文件）
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
# 阶段 2：运行（最终镜像里只有 nginx 和 dist，没有源码、没有 Node、没有密钥）
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
