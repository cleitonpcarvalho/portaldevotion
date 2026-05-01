from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import UserProfile
from orders.models import Order, OrderItem
from products.models import Product


class Command(BaseCommand):
    help = "Cria 3 encomendas de teste pendentes para a distribuidora_teste."

    @transaction.atomic
    def handle(self, *args, **options):
        user_model = get_user_model()

        user, _ = user_model.objects.get_or_create(
            username="distribuidora_teste",
            defaults={
                "email": "distribuidora_teste@portaldevotion.local",
                "is_active": True,
            },
        )
        profile, _ = UserProfile.objects.get_or_create(
            user=user,
            defaults={
                "role": UserProfile.ROLE_DISTRIBUIDORA,
            },
        )

        if profile.role != UserProfile.ROLE_DISTRIBUIDORA:
            profile.role = UserProfile.ROLE_DISTRIBUIDORA
            profile.save(update_fields=["role"])

        products = list(Product.objects.filter(is_active=True).order_by("id")[:2])
        if not products:
            self.stdout.write(self.style.ERROR("Nenhum produto ativo encontrado."))
            return

        first_product = products[0]
        second_product = products[1] if len(products) > 1 else None

        created_order_codes = []

        def create_order(items_definition):
            order = Order.objects.create(
                distribuidora=profile,
                status=Order.STATUS_PENDING,
                total_amount=Decimal("0.00"),
                total_points=Decimal("0.00"),
            )

            total_amount = Decimal("0.00")
            total_points = Decimal("0.00")

            for product, quantity in items_definition:
                subtotal = (product.price_admin * quantity).quantize(Decimal("0.01"))
                line_points = (product.points * quantity).quantize(Decimal("0.01"))

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    unit_price=product.price_admin,
                    unit_points=product.points,
                    subtotal=subtotal,
                )

                total_amount += subtotal
                total_points += line_points

            order.total_amount = total_amount.quantize(Decimal("0.01"))
            order.total_points = total_points.quantize(Decimal("0.01"))
            order.payment_reference = order.order_code
            order.save(update_fields=["total_amount", "total_points", "payment_reference"])
            created_order_codes.append(order.order_code)

        create_order([(first_product, 1)])
        create_order([(first_product, 2)])
        if second_product:
            create_order([(first_product, 1), (second_product, 1)])
        else:
            create_order([(first_product, 1)])

        self.stdout.write(self.style.SUCCESS("Encomendas de teste criadas com sucesso:"))
        for code in created_order_codes:
            self.stdout.write(f"- {code}")
