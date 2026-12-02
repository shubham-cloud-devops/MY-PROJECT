
from django.urls import path
from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("categories/", views.categories, name="categories"),
    path("products/", views.products, name="products"),
    path("products/<int:pk>/", views.product_detail, name="product-detail"),
    path("orders/", views.orders, name="orders"),
]

