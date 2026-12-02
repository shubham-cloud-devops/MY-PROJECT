
from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .models import Category, Product, Order, OrderItem
from .serializers import CategorySerializer, ProductSerializer, OrderSerializer


@api_view(["GET"])
def home(request):
    return Response({
        "application": "CartNova",
        "message": "CartNova API is running",
        "products": "/api/products/",
        "categories": "/api/categories/",
        "orders": "/api/orders/"
    })


@api_view(["GET"])
def categories(request):
    data = Category.objects.all()
    return Response(CategorySerializer(data, many=True).data)


@api_view(["GET"])
def products(request):
    data = Product.objects.select_related("category").all()

    search = request.GET.get("search")
    category = request.GET.get("category")

    if search:
        data = data.filter(name__icontains=search)

    if category:
        data = data.filter(category__name__iexact=category)

    return Response(ProductSerializer(data, many=True).data)


@api_view(["GET"])
def product_detail(request, pk):
    try:
        product = Product.objects.get(pk=pk)
        return Response(ProductSerializer(product).data)
    except Product.DoesNotExist:
        return Response(
            {"error": "Product not found"},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(["GET", "POST"])
def orders(request):
    if request.method == "GET":
        data = Order.objects.prefetch_related("items").all().order_by("-created_at")
        return Response(OrderSerializer(data, many=True).data)

    name = request.data.get("customer_name")
    email = request.data.get("email")
    items = request.data.get("items", [])

    if not name or not email or not items:
        return Response(
            {"error": "Customer name, email and items are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():
            total = 0
            validated_items = []

            for item in items:
                product = Product.objects.select_for_update().get(
                    pk=item["product_id"]
                )
                quantity = int(item["quantity"])

                if quantity < 1:
                    raise ValueError("Quantity must be at least 1")

                if product.stock < quantity:
                    raise ValueError(f"Insufficient stock for {product.name}")

                total += product.price * quantity
                validated_items.append((product, quantity))

            order = Order.objects.create(
                customer_name=name,
                email=email,
                total_amount=total
            )

            for product, quantity in validated_items:
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    price=product.price
                )
                product.stock -= quantity
                product.save(update_fields=["stock"])

        return Response(
            OrderSerializer(order).data,
            status=status.HTTP_201_CREATED
        )

    except (Product.DoesNotExist, KeyError, ValueError, TypeError) as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_400_BAD_REQUEST
        )

