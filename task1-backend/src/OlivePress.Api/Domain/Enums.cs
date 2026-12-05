namespace OlivePress.Api.Domain;

public enum UserRole
{
    Customer,
    Admin
}

public enum Currency
{
    NIS,
    JOD,
    USD
}

public enum OrderStatus
{
    Pending,
    Accepted,
    Rejected,
    Processing,
    Completed
}

public enum PaymentStatus
{
    Unpaid,
    PartiallyPaid,
    Paid
}
