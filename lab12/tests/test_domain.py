import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from domain import positive_integer, validate_product_payload, calculate_total


def test_positive_integer_accepts_positive():
    assert positive_integer("3") == 3


def test_positive_integer_rejects_zero():
    with pytest.raises(ValueError):
        positive_integer(0)


def test_product_payload_normalizes():
    result = validate_product_payload({"name": " Лампа ", "price": "100.5", "stock": "4", "categoryId": "1"})
    assert result["name"] == "Лампа"
    assert result["price"] == 100.5


def test_product_payload_rejects_negative_price():
    with pytest.raises(ValueError):
        validate_product_payload({"name": "X", "price": -1, "stock": 0, "categoryId": 1})


def test_calculate_total():
    assert calculate_total([{"price": 100, "quantity": 2}, {"price": 50, "quantity": 1}]) == 250


def test_product_payload_rejects_fractional_stock():
    with pytest.raises(ValueError):
        validate_product_payload({"name": "X", "price": 10, "stock": 1.5, "categoryId": 1})


def test_product_payload_rejects_non_finite_price():
    with pytest.raises(ValueError):
        validate_product_payload({"name": "X", "price": "NaN", "stock": 1, "categoryId": 1})


def test_product_payload_rejects_fractional_category():
    with pytest.raises(ValueError):
        validate_product_payload({"name": "X", "price": 10, "stock": 1, "categoryId": 1.5})
