import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { DataSource, Repository } from "typeorm";

import { AppModule } from "../src/app.module";
import { Movie, Genre } from "../src/movies/entities/movie.entity";

describe("Movies E2E", () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let movieRepository: Repository<Movie>;

  type SeedMovie = Pick<
    Movie,
    "title" | "director" | "genre" | "year" | "rating" | "synopsis"
  >;

  const seedMovies: SeedMovie[] = [
    {
      title: "Inception",
      director: "C. Nolan",
      genre: Genre.SCIFI,
      year: 2010,
      rating: 8.8,
      synopsis: "Dream infiltration",
    },
    {
      title: "Interstellar",
      director: "C. Nolan",
      genre: Genre.SCIFI,
      year: 2014,
      rating: 8.6,
      synopsis: "Space travel",
    },
    {
      title: "The Godfather",
      director: "F. Coppola",
      genre: Genre.DRAMA,
      year: 1972,
      rating: 9.2,
      synopsis: "Mafia family",
    },
    {
      title: "Pulp Fiction",
      director: "Q. Tarantino",
      genre: Genre.DRAMA,
      year: 1994,
      rating: 8.9,
      synopsis: "Crime stories",
    },
    {
      title: "The Dark Knight",
      director: "C. Nolan",
      genre: Genre.ACTION,
      year: 2008,
      rating: 9.0,
      synopsis: "Batman vs Joker",
    },
    {
      title: "Toy Story",
      director: "J. Lasseter",
      genre: Genre.ANIMATION,
      year: 1995,
      rating: 8.3,
      synopsis: "Animated toys",
    },
  ];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );

    await app.init();

    dataSource = app.get(DataSource);
    movieRepository = dataSource.getRepository(Movie);
  });

  afterAll(async () => {
    await dataSource.query("DELETE FROM movies");
    await app.close();
  });

  describe("GET /movies/search", () => {
    beforeAll(async () => {
      await dataSource.query("DELETE FROM movies");
      await movieRepository.save(
        seedMovies.map((movie) => movieRepository.create(movie)),
      );
    });

    it("D1 GET /movies/search -> 6 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search")
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(6);

      const titles = response.body.map(
        (movie: { title: string }) => movie.title,
      );

      expect(titles).toEqual(
        expect.arrayContaining([
          "Inception",
          "Interstellar",
          "The Godfather",
          "Pulp Fiction",
          "The Dark Knight",
          "Toy Story",
        ]),
      );
    });

    it("D2 GET /movies/search?genre=sci-fi -> 2 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=sci-fi")
        .expect(200);

      expect(response.body).toHaveLength(2);

      const titles = response.body.map(
        (movie: { title: string }) => movie.title,
      );

      expect(titles).toEqual(
        expect.arrayContaining(["Inception", "Interstellar"]),
      );
    });

    it("D3 GET /movies/search?year=1994 -> 1 película", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=1994")
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe("Pulp Fiction");
    });

    it("D4 GET /movies/search?minRating=9.0 -> 2 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?minRating=9.0")
        .expect(200);

      expect(response.body).toHaveLength(2);

      const titles = response.body.map(
        (movie: { title: string }) => movie.title,
      );

      expect(titles).toEqual(
        expect.arrayContaining(["The Godfather", "The Dark Knight"]),
      );
    });

    it("D5 GET /movies/search?genre=drama&minRating=9.0 -> 1 película", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=drama&minRating=9.0")
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe("The Godfather");
    });

    it("D6 GET /movies/search?genre=horror -> 0 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=horror")
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it("D7 GET /movies/search?year=2030 -> 0 películas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=2030")
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it("D8 GET /movies/search?year=invalid -> 422 con mensaje de validación", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=invalid")
        .expect(422);

      const message = Array.isArray(response.body.message)
        ? response.body.message.join(" ")
        : String(response.body.message);

      expect(message).toContain("year");
    });
  });
});
