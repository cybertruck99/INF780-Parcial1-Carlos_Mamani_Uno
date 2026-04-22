import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";

import { MoviesController } from "./movies.controller";
import { MoviesService } from "./movies.service";
import { Genre, Movie } from "./entities/movie.entity";

const mockMoviesService = {
  create: jest.fn(),
  findAll: jest.fn(),
  search: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe("MoviesController (Integration)", () => {
  let app: INestApplication;

  const mockMovie: Movie = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    title: "The Godfather",
    director: "F. Coppola",
    genre: Genre.DRAMA,
    year: 1972,
    rating: 9.2,
    synopsis: "Mafia classic",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MoviesController],
      providers: [
        {
          provide: MoviesService,
          useValue: mockMoviesService,
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it("C1 GET /movies/search -> 200, body array y service.search llamado con {}", async () => {
    mockMoviesService.search.mockResolvedValue([mockMovie]);

    const response = await request(app.getHttpServer())
      .get("/movies/search")
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(mockMoviesService.search).toHaveBeenCalledWith({});
  });

  it("C2 GET /movies/search?genre=drama -> 200 y service.search llamado con { genre: 'drama' }", async () => {
    mockMoviesService.search.mockResolvedValue([mockMovie]);

    await request(app.getHttpServer())
      .get("/movies/search?genre=drama")
      .expect(200);

    expect(mockMoviesService.search).toHaveBeenCalledWith({
      genre: Genre.DRAMA,
    });
  });

  it("C3 GET /movies/search?year=2010&minRating=8.5 -> 200 y los valores llegan como number", async () => {
    mockMoviesService.search.mockResolvedValue([]);

    await request(app.getHttpServer())
      .get("/movies/search?year=2010&minRating=8.5")
      .expect(200);

    const arg = mockMoviesService.search.mock.calls[0][0] as {
      year: number;
      minRating: number;
    };

    expect(arg).toEqual({
      year: 2010,
      minRating: 8.5,
    });
    expect(typeof arg.year).toBe("number");
    expect(typeof arg.minRating).toBe("number");
  });

  it("C4 GET /movies/search?genre=invalid -> 422 y mensaje de error sobre enum Genre", async () => {
    const response = await request(app.getHttpServer())
      .get("/movies/search?genre=invalid")
      .expect(422);

    const message = Array.isArray(response.body.message)
      ? response.body.message.join(" ")
      : String(response.body.message);

    expect(message).toContain("genre");
    expect(message).toContain("must be one of the following values");
  });

  it("C5 GET /movies/search?year=1500 -> 422 y mensaje de error sobre rango de year", async () => {
    const response = await request(app.getHttpServer())
      .get("/movies/search?year=1500")
      .expect(422);

    const message = Array.isArray(response.body.message)
      ? response.body.message.join(" ")
      : String(response.body.message);

    expect(message).toContain("year");
  });

  it("C6 GET /movies/search?minRating=11 -> 422 y mensaje de error sobre rango de minRating", async () => {
    const response = await request(app.getHttpServer())
      .get("/movies/search?minRating=11")
      .expect(422);

    const message = Array.isArray(response.body.message)
      ? response.body.message.join(" ")
      : String(response.body.message);

    expect(message).toContain("minRating");
  });
});
