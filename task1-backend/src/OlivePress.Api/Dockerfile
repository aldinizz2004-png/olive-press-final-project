FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/OlivePress.Api/OlivePress.Api.csproj src/OlivePress.Api/
RUN dotnet restore src/OlivePress.Api/OlivePress.Api.csproj
COPY src/OlivePress.Api/ src/OlivePress.Api/
RUN dotnet publish src/OlivePress.Api/OlivePress.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:5001
EXPOSE 5001
ENTRYPOINT ["dotnet", "OlivePress.Api.dll"]
