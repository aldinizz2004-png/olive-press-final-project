FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/OlivePress.EmailService/OlivePress.EmailService.csproj src/OlivePress.EmailService/
RUN dotnet restore src/OlivePress.EmailService/OlivePress.EmailService.csproj
COPY src/OlivePress.EmailService/ src/OlivePress.EmailService/
RUN dotnet publish src/OlivePress.EmailService/OlivePress.EmailService.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:5002
EXPOSE 5002
ENTRYPOINT ["dotnet", "OlivePress.EmailService.dll"]
