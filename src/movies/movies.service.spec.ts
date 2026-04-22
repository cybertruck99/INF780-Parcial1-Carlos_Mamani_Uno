import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { ObjectLiteral, Repository, MoreThanOrEqual } from "typeorm";

import { MoviesService } from "./movies.service";
import { Movie, Genre } from "./entities/movie.entity";

type MockRepository<T extends ObjectLiteral = any> = Partial<
  Record<keyof Repository<T>, jest.Mock>
>;

const createMockRepository = <
  T extends ObjectLiteral = any,
>(): MockRepository<T> => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOneBy: jest.fn(),
  merge: jest.fn(),
  remove: jest.fn(),
});

describe("MoviesService", () => {
  let service: MoviesService;
  let repository: MockRepository<Movie>;

  const mockMovies: Movie[] = [
    {
      id: "550e8400-e29b-41d4-a716-446655440000",
      title: "The Godfather",
      director: "F. Coppola",
      genre: Genre.DRAMA,
      year: 1972,
      rating: 9.2,
      synopsis: "Mafia classic",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "660e8400-e29b-41d4-a716-446655440000",
      title: "Inception",
      director: "C. Nolan",
      genre: Genre.SCIFI,
      year: 2010,
      rating: 8.8,
      synopsis: "Dreams inside dreams",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MoviesService,
        {
          provide: getRepositoryToken(Movie),
          useValue: createMockRepository(),
        },
      ],
    }).compile();

    service = module.get<MoviesService>(MoviesService);
    repository = module.get<MockRepository<Movie>>(getRepositoryToken(Movie));
    jest.clearAllMocks();
  });

  it("debe estar definido", () => {
    expect(service).toBeDefined();
  });

  it("B1 search() sin filtros debe llamar a repository.find con where vacío y retornar todas las películas", async () => {
    repository.find!.mockResolvedValue(mockMovies);

    const result = await service.search({});

    expect(repository.find).toHaveBeenCalledWith({ where: {} });
    expect(result).toEqual(mockMovies);
  });

  it("B2 search({ genre: 'drama' }) debe llamar a repository.find con where { genre: 'drama' }", async () => {
    repository.find!.mockResolvedValue([mockMovies[0]]);

    const result = await service.search({ genre: Genre.DRAMA });

    expect(repository.find).toHaveBeenCalledWith({
      where: { genre: Genre.DRAMA },
    });
    expect(result).toEqual([mockMovies[0]]);
  });

  it("B3 search({ year: 2010 }) debe llamar a repository.find con where { year: 2010 }", async () => {
    repository.find!.mockResolvedValue([mockMovies[1]]);

    const result = await service.search({ year: 2010 });

    expect(repository.find).toHaveBeenCalledWith({
      where: { year: 2010 },
    });
    expect(result).toEqual([mockMovies[1]]);
  });

  it("B4 search({ minRating: 8.0 }) debe llamar a repository.find con MoreThanOrEqual(8.0)", async () => {
    repository.find!.mockResolvedValue(mockMovies);

    await service.search({ minRating: 8.0 });

    const calledArg = repository.find!.mock.calls[0][0] as {
      where: {
        rating: ReturnType<typeof MoreThanOrEqual>;
      };
    };

    expect(calledArg.where).toEqual(
      expect.objectContaining({
        rating: MoreThanOrEqual(8.0),
      }),
    );
  });

  it("B5 search({ genre, year, minRating }) debe combinar los tres filtros en el where", async () => {
    repository.find!.mockResolvedValue([mockMovies[0]]);

    await service.search({
      genre: Genre.DRAMA,
      year: 1972,
      minRating: 9.0,
    });

    const calledArg = repository.find!.mock.calls[0][0] as {
      where: {
        genre: Genre;
        year: number;
        rating: ReturnType<typeof MoreThanOrEqual>;
      };
    };

    expect(calledArg.where.genre).toBe(Genre.DRAMA);
    expect(calledArg.where.year).toBe(1972);
    expect(calledArg.where.rating).toEqual(MoreThanOrEqual(9.0));
  });

  it("B6 search() debe retornar un array vacío si el repositorio no encuentra coincidencias", async () => {
    repository.find!.mockResolvedValue([]);

    const result = await service.search({
      genre: Genre.HORROR,
      year: 2030,
      minRating: 9.5,
    });

    expect(repository.find).toHaveBeenCalled();
    expect(result).toEqual([]);
  });
});
