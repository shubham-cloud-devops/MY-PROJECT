from django.db import transaction
from django.db.models import Q
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import Category, Product, Order, OrderItem
from .serializers import CategorySerializer, ProductSerializer, OrderSerializer


@api_view(["GET"])
def home(request):
    return Response({
        "application": "CartNova",
        "status": "online",
        "products": "/api/products/",
        "categories": "/api/categories/",
        "orders": "/api/orders/",
        "admin": "/admin/"
    })


@api_view(["GET"])
def categories(request):
    data = Category.objects.all().order_by("name")
    return Response(CategorySerializer(data, many=True).data)


@api_view(["GET"])
def products(request):
    data = Product.objects.select_related("category").all()
    search = request.query_params.get("search", "").strip()
    category = request.query_params.get("category", "").strip()
    min_price = request.query_params.get("min_price")
    max_price = request.query_params.get("max_price")
    min_rating = request.query_params.get("min_rating")
    in_stock = request.query_params.get("in_stock")

    if search:
        data = data.filter(
            Q(name__icontains=search) |
            Q(description__icontains=search) |
            Q(category__name__icontains=search)
        )
    if category:
        data = data.filter(category__name__iexact=category)
    if min_price:
        data = data.filter(price__gte=min_price)
    if max_price:
        data = data.filter(price__lte=max_price)
    if min_rating:
        data = data.filter(rating__gte=min_rating)
    if in_stock in ("1", "true", "yes"):
        data = data.filter(stock__gt=0)

    ordering = request.query_params.get("ordering", "")
    if ordering in ("price", "-price", "rating", "-rating", "created_at", "-created_at", "name", "-name"):
        data = data.order_by(ordering)
    else:
        data = data.order_by("-created_at", "name")
    return Response(ProductSerializer(data, many=True).data)


@api_view(["GET"])
def product_detail(request, pk):
    try:
        product = Product.objects.select_related("category").get(pk=pk)
        return Response(ProductSerializer(product).data)
    except Product.DoesNotExist:
        return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)


@api_view(["GET", "POST"])
def orders(request):
    if request.method == "GET":
        data = Order.objects.prefetch_related("items__product").all().order_by("-created_at")
        return Response(OrderSerializer(data, many=True).data)

    name = request.data.get("customer_name")
    email = request.data.get("email")
    items = request.data.get("items", [])
    if not name or not email or not items:
        return Response({"error": "Customer name, email and items are required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        with transaction.atomic():
            total = 0
            validated_items = []
            for item in items:
                product = Product.objects.select_for_update().get(pk=item["product_id"])
                quantity = int(item["quantity"])
                if quantity < 1:
                    raise ValueError("Quantity must be at least 1")
                if product.stock < quantity:
                    raise ValueError(f"Insufficient stock for {product.name}")
                total += product.price * quantity
                validated_items.append((product, quantity))

            order = Order.objects.create(customer_name=name.strip(), email=email.strip(), total_amount=total)
            for product, quantity in validated_items:
                OrderItem.objects.create(order=order, product=product, quantity=quantity, price=product.price)
                product.stock -= quantity
                product.save(update_fields=["stock"])

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
    except Product.DoesNotExist:
        return Response({"error": "One of the selected products no longer exists"}, status=status.HTTP_400_BAD_REQUEST)
    except (KeyError, ValueError, TypeError) as error:
        return Response({"error": str(error)}, status=status.HTTP_400_BAD_REQUEST)
