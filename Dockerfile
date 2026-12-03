# jun-hub — no build stage. Just copy static files into nginx.
FROM nginx:alpine

# Replace the default nginx config (root = CV, /hub/ = hub)
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Hub (React + htm + vanilla tools)
COPY hub/ /usr/share/nginx/html/hub/

# CV — build output copied in from outside (jun-cv, gitignored)
COPY cv/ /usr/share/nginx/html/cv/

EXPOSE 80
